---
spec: SPEC-0243
spec_sha: 3d6d7ee5ff9e64111801e55008ecc50df90e03567512e984950b8cb6ac6c07f6
contract_sha: da63038660c52037461dea7d35ae477ca6319981981fc85bd01c28ad8577fcc0
---

# Implementation Prompt: SPEC-0243 Pure check declaration inventory and deterministic check-plan resolution for #135 S1

## Source Spec

- backlog/tasks/task-268 - architecture-check-declaration-inventory-and-deterministic-check-plan-resolution-for-135-S1.md
- https://github.com/ricardowendell/peritia/issues/135
- docs/analysis/architecture/check-harness-owner-map.md
- docs/evals/check-harness-design.md
- scripts/lib/check-catalog.mjs
- src/capabilities/spec/contract.ts
- docs/glossary.md
- docs/architecture.md

## Requirements

- [required] [OB-1] The implementation MUST add `src/capabilities/check/plan.ts` as a pure, effect-free strict Node 24 erasable-TypeScript capability module. (source: SPEC-0243 OB-1).
- [required] [OB-2] As a stricter local rule than the `capability-purity` boundary (`.dependency-cruiser.mjs:43-57`, which permits `node:crypto`), it MUST NOT import `scripts/**`, `src/adapters/**`, `src/cli/**`, any Node built-in (`node:fs`, `node:child_process`, `node:crypto`, etc.) or any package dependency. (source: SPEC-0243 OB-2).
- [required] [OB-3] and MUST NOT read files, spawn processes, observe the subject, execute checks, use `Date`, timers or randomness. (source: SPEC-0243 OB-3).
- [suggested] [OB-4] It MAY `import type` of `Criterion` and `Obligation` from `../spec/contract.ts` (allowed by capability-purity). (source: SPEC-0243 OB-4).
- [required] [OB-5] MUST NOT redefine, rename or alias either type. (source: SPEC-0243 OB-5).
- [required] [OB-6] The implementation MUST export from `src/capabilities/check/plan.ts` frozen runtime constants and their derived types: `AVAILABILITY_STATUSES = ["declared", "undeclared", "invalid"]`, `APPLICABILITY_STATUSES = ["applicable", "not-applicable", "unknown"]`, `REQUIRED_STATUSES = ["required", "not-required", "unknown"]`, `CLOSURE_STATUSES = ["known", "unknown"]`, `CLOSURE_SCOPES = ["changed-inputs", "full-subject-or-fresh-execution"]`, and `resolveCheckPlan(request)`. (source: SPEC-0243 OB-6).
- [required] [OB-7] These enumerations are check-plan-local: they MUST NOT redefine or replace the existing `SEMANTIC_CLOSURE_SCOPES`/`SEMANTIC_CLOSURE_STATUSES`/`SEMANTIC_APPLICABILITY_STATES` vocabulary in `src/capabilities/evidence/semantic-projection.ts:261-282`; they cover different axes (plan-time closure over explicit declarations/diff/input dependencies vs. bundle-fact semantic closure over supplied evidence). (source: SPEC-0243 OB-7).
- [required] [OB-8] The resolver MUST NOT import `semantic-projection.ts`. (source: SPEC-0243 OB-8).
- [required] [OB-9] The implementation MUST define and export the request and result types so the resolver accepts: `declarations` (canonical catalog-shaped entries: required `id`, `argv` non-empty string array, `profiles` non-empty string array, `classification` non-empty string, `effect` non-empty string; optional `title`, `description`, `modality`, `prerequisites`, `timeoutSeconds`, `owner`, `files`, `exitCodes`, `skipRules`, `profileArgv`), the canonical catalog metadata `profiles` (declared profile ids, from `PROFILES`) and `effect_classes` (declared effect classes, from `EFFECT_CLASSES`), and explicit caller inputs: `activity` (`profile` string or null, `check_ids` explicit complete selection or null), `policy` (`required_check_ids` or null, `authority` `{ kind, status }` or null, `obligations` `Obligation[]` or null), `risk` (`level` `"low" | "medium" | "high" | "unknown" | null`, `check_ids` or null), `diff` (`paths` or null, `complete` boolean), `input_dependencies` (map check id -> `{ paths, complete }` or null) and `criteria` (`Criterion[]` or null). (source: SPEC-0243 OB-9).
- [suggested] [OB-10] Declarations MAY carry additional catalog fields (`output`, `intentionalDifferences`, `testGlobs`, ...); the resolver validates only the fields listed here and ignores the rest. (source: SPEC-0243 OB-10).
- [required] [OB-11] The plan MUST return `entries` sorted by `id` in code-unit ascending order (never `localeCompare`), each entry separating: `declared` (boolean), `availability` (`status`, `reasons`), `applicability` (`status`, `reasons`), `required_status` (`status`, `reasons`), `authority` (`kind`, `status`, `source`), `closure` (`status`, `scope`, `inputs`, `reasons`), `argv`, `effect`, `timeout_seconds`, `owner` and `prerequisites`, plus top-level `profile` (the caller's `activity.profile` string when non-empty, preserved verbatim even if not declared, else `null`), `authority`, sorted summary id lists `required_check_ids`, `applicable_check_ids`, `unknown_applicability_ids`, `unknown_required_status_ids`, `undeclared_check_ids`, boolean `closure_complete`, `obligations: { provided, items }`, `criteria: { provided, items }` and deterministic `findings`. (source: SPEC-0243 OB-11).
- [required] [OB-12] Repeated calls with equal input MUST produce deeply equal plans. (source: SPEC-0243 OB-12).
- [required] [OB-13] MUST NOT mutate any input object or array. (source: SPEC-0243 OB-13).
- [required] [OB-14] The implementation MUST apply the exact separation and conservative rules pinned under **Contract** below (declaration validation/availability, applicability precedence, required-status precedence, caller-only authority, conservative input closure, obligations/criteria pass-through, deterministic findings). (source: SPEC-0243 OB-14).
- [required] [OB-15] The implementation MUST add `scripts/lib/check-plan.mjs` as a thin compatibility wrapper over `src/capabilities/check/plan.ts`: it re-exports the runtime exports (the five frozen constants and `resolveCheckPlan`) and references the request/result types from `plan.ts` in a JSDoc `@typedef`/`@see` comment (a `.mjs` module cannot re-export TypeScript types), and exports `resolveCatalogCheckPlan(request)` that supplies `CHECKS` as `declarations`, `Object.keys(PROFILES)` as `profiles`, `EFFECT_CLASSES` as `effect_classes` and sets each declaration's `argv` to `argvFor(entry, profile)` where `profile` is `request.activity?.profile` when it is a string, else `null`. (source: SPEC-0243 OB-15).
- [required] [OB-16] `argvFor` in `scripts/lib/check-catalog.mjs` MUST stay the only owner of profile-argv override logic. (source: SPEC-0243 OB-16).
- [required] [OB-17] the wrapper MUST NOT contain plan, applicability, closure or validation logic of its own, read files, spawn processes or mutate the canonical `CHECKS` objects. (source: SPEC-0243 OB-17).
- [required] [OB-18] The implementation MUST add model-free `node:test` suites `src/capabilities/check/plan.test.ts` (pure module; no `.mjs` import and no filesystem) and `scripts/lib/check-plan.test.mjs` (wrapper; may import `check-catalog.mjs` and `check-plan.mjs`, no filesystem mutation, no subprocess) covering every rule in **Contract** below, including the negative cases: unknown applicability never becomes optional/not-required; unknown or malformed/incomplete diff or input dependencies yield `full-subject-or-fresh-execution` (`diff-invalid` and `input-dependencies-invalid` included); invalid/duplicate declarations are explicit (duplicates dropped from `entries` with only their finding, all failure codes in an entry's `reasons` and findings); the `invalid-canonical-catalog` branch; closure reasons for `undeclared`/`invalid` entries are exactly `["declaration-unavailable"]`; `risk.level: "high"` makes risk-selected checks required while lower/unknown levels keep them applicable but not required; malformed caller inputs (except `policy.authority`, handled under Authority as `invalid-caller-authority`, the canonical catalog fields and the `diff`/`input_dependencies` shape) are treated as null with `malformed-caller-input` findings; malformed authority is treated as absent with `invalid-caller-authority` and never uplifts authority; invalid `argv` declarations are invalid; obligations and criteria stay distinct and unmodified; input order does not change the plan for unique ids; and the catalog wrapper resolves the `ci` override of `eval-harness-tests` through `argvFor` while the pure resolver simply copies supplied `argv`. (source: SPEC-0243 OB-18).
- [required] [OB-19] The implementation MUST NOT change `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`, `src/capabilities/spec/contract.ts`, `docs/glossary.md`, `docs/pipeline.md`, `docs/milestones/V2.34.0.md`, `docs/architecture.md`, package/lockfile, CI, prompts, fixtures, existing contracts or any other file; only the six declared files may change (in `scripts/lib/typescript-migration-rules.test.mjs` only the legacy wrapper-count baseline `libModules.length` from `39` to `40` is updated to admit the new wrapper; no other assertion changes). (source: SPEC-0243 OB-19).
- [required] [OB-20] The implementation MUST update this spec's Results and `status: implemented` only after all declared gates pass in the worktree. (source: SPEC-0243 OB-20).
- [required] [OB-21] Unknown closure MUST NOT silently narrow to changed inputs. (source: SPEC-0243 OB-21).
- [required] [OB-22] The resolver MUST NOT rewrite, sort, deduplicate or synthesize obligations or criteria. (source: SPEC-0243 OB-22).
- [required] [OB-23] MUST NOT derive obligations from check declarations, required status or acceptance criteria. (source: SPEC-0243 OB-23).
- [required] [OB-24] and MUST NOT expose criteria as obligations. (source: SPEC-0243 OB-24).

## Entities

- [suggested] `scripts/lib/check-catalog.mjs` (`CHECKS`, `PROFILES`, `EFFECT_CLASSES`, `argvFor`), `src/capabilities/spec/contract.ts` (`Obligation`, `Criterion`), `src/capabilities/check/plan.ts`, `src/capabilities/check/plan.test.ts`, `scripts/lib/check-plan.mjs`, `scripts/lib/check-plan.test.mjs`, `docs/analysis/architecture/check-harness-owner-map.md`, `docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md`. (source: SPEC-0243 Prompt Notes Entities).

## Approach

- [suggested] implement pure resolver and exported types/constants in `plan.ts`; implement thin catalog wrapper; write pure and wrapper tests; run declared gates in the worktree; record exact Results and `status: implemented`; commit locally. (source: SPEC-0243 Prompt Notes Approach).

## Operations

- [suggested] Step 1 read owner-map GAP-1/GAP-2/S1 and catalog/spec-contract shapes; Step 2 pure resolver; Step 3 wrapper; Step 4 pure + wrapper tests; Step 5 gates and Results/status; Step 6 local commit. (source: SPEC-0243 Prompt Notes Operations).

## Norms

- [suggested] deterministic code-unit ordering, explicit reason codes, no silent optionality, no mutation, no attribution of authority beyond caller input, no redefinition of Obligation/AcceptanceCriterion, honest scope boundary. (source: SPEC-0243 Prompt Notes Norms).

## Safeguards

- [suggested] only five declared files; never edit catalog/spec contract/glossary/policy/horizon/package/CI/prompts/fixtures or existing contracts; no scripts import in pure capability; no process/fs/network/model use; stop and report a blocker instead of bypassing constraints. (source: SPEC-0243 Prompt Notes Safeguards).

## Structure

- [write] `docs/specs/active/SPEC-0243-check-declaration-inventory-and-deterministic-plan-resolution.md` — allowed implementation path.
- [write] `src/capabilities/check/plan.ts` — allowed implementation path.
- [write] `src/capabilities/check/plan.test.ts` — allowed implementation path.
- [write] `scripts/lib/check-plan.mjs` — allowed implementation path.
- [write] `scripts/lib/check-plan.test.mjs` — allowed implementation path.
- [write] `scripts/lib/typescript-migration-rules.test.mjs` — allowed implementation path.

## Verification

- [required] AC-1: `src/capabilities/check/plan.ts` is a pure effect-free strict-TS module exporting the frozen availability/applicability/required-status/closure status and closure-scope constants, request/result types and `resolveCheckPlan(request)`; it imports only types `Criterion`/`Obligation` from `../spec/contract.ts`, has no scripts/adapter/Node-built-in/dependency import, and produces deterministic sorted entries with `declared` boolean, separating availability (`declared`/`undeclared`/`invalid`), applicability (`applicable`/`not-applicable`/`unknown`), required status (`required`/`not-required`/`unknown`), caller-only authority, conservative closure (`known`/`unknown`; `changed-inputs` vs `full-subject-or-fresh-execution`), argv, effect, timeout, owner, prerequisites, sorted summary ids and findings. (source: SPEC-0243 AC-1).
- [required] AC-2: Unknown applicability is explicit and never silently optional; unknown or invalid diff or input dependencies conservatively yield `full-subject-or-fresh-execution` with null inputs; `closure_complete` follows the pinned rule; obligations and criteria pass through unchanged and distinct with no synthesis or redefinition. (source: SPEC-0243 AC-2).
- [required] AC-3: `scripts/lib/check-plan.mjs` is a thin wrapper that feeds canonical `CHECKS`/`PROFILES`/`EFFECT_CLASSES` and uses `argvFor(entry, profile)` as the only profile-argv resolver; `plan.test.ts` and `check-plan.test.mjs` are model-free `node:test` suites covering all pinned rules and negative cases, catalog coverage and the `ci` override reuse, with no live execution. (source: SPEC-0243 AC-3).
- [required] AC-4: All declared gates pass in the worktree; only the five declared files change; catalog, spec contract, glossary, policy, horizon manifest, prompts, fixtures, package/lockfile, CI and existing contracts stay unchanged. (source: SPEC-0243 AC-4).
- [required] AC-5: This spec carries updated Results and `status: implemented`, and `spec-check` holds against the declared base. (source: SPEC-0243 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the five declared files changed, and this spec's Results and status are updated.
