---
id: SPEC-0134
title: Risk overlays and scoped readiness make bootstrap proposals activity-specific and fail-closed
status: implemented
priority: P0
task: TASK-158
milestone: V2.3.0
capabilities:
  - pipeline
  - evidence
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-158 - bootstrap-risk-overlays-scoped-readiness-and-four-project-comparison.md
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.3.0.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0133-progressive-documentation.md
  - docs/evals/bootstrap-docs.md
related_decisions:
  - ADR-0004
depends_on: []
blocks: []
files:
  - skills/bootstrap-project-harness/scripts/bootstrap-readiness.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-readiness.test.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-plan.test.mjs
  - skills/bootstrap-project-harness/scripts/fixtures/readiness-baseline.json
  - docs/evals/bootstrap-readiness.md
  - docs/evals/bootstrap-plan.md
  - docs/specs/active/SPEC-0134-bootstrap-readiness.md
tests:
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0134-bootstrap-readiness.md
---

# SPEC-0134: Risk overlays and scoped readiness make bootstrap proposals activity-specific and fail-closed

> **M2 continuation B4 (issue #50).** Groomed 2026-12-16 under active horizon
> `V2.3.0` (capabilities `pipeline`, `evidence`, `evals`), after `SPEC-0133`
> merged. Pure deterministic rules, no paid draws, no apply/write path, no new
> dependency, framework or policy engine. Python-first proof over the frozen B1
> observation/B2–B3 planner.

## Purpose

The B2/B3 planner is activity-aware but has no representation of project risk
or contextual readiness: it cannot explain which requirements apply, which
unknowns need a question, or whether an activity is ready. This slice adds a
small scoped `ProjectProfile` with tri-state risk overlays (sensitive data,
destructive operations, external consumers), a `RequirementSet`, `Gap`s and an
activity-scoped fail-closed `ReadinessReport`; integrates present-risk
safeguards into the pure planner (a sensitive prototype gets safeguards
immediately even when investigating a hypothesis); and proves the result with a
four-project deterministic comparison against current full bootstrap and a
static minimal baseline for issue #50.

## Scope

- **F0 — pure profile, risk overlays and readiness contract (`bootstrap-readiness.mjs`).**
  - Add `skills/bootstrap-project-harness/scripts/bootstrap-readiness.mjs`
    (stdlib-only ESM; no filesystem/child-process/network access, no writes,
    no inline content/apply field, no policy DSL/dependency) exporting:
    `READINESS_SCHEMA_VERSION = "1.0.0"`, `PROFILE_SCHEMA_VERSION = "1.0.0"`,
    `RISK_KEYS = ["sensitive_data", "destructive_operations", "external_consumers"]`,
    `RISK_STATES = ["present", "absent", "unknown"]`,
    `READINESS_ACTIVITIES = ["investigate_hypothesis", "implement_vertical_slice", "release_artifact"]`,
    `ARCHETYPES`, `PHASES`, `RISK_OVERLAYS`, `normalizeProfile(profile)`,
    `assessReadiness(observation, profile, { activity, existingPaths })` and
    `renderReadinessReport(report)`.
  - `ProjectProfile` validation: optional/missing profile defaults to phase
    `unknown`, archetype `unknown`, all three risks `unknown` and empty
    `policy`; explicit `schema_version` must be `1.0.0`; `phase` is
    `H0|H1|H2|H3|H4|unknown`, `archetype` is one of a small closed set
    (research, cli, library, service, web, data, infrastructure, agentic,
    mixed, unknown), each risk must be `present|absent|unknown` (missing keys
    become `unknown`, invalid values throw), `policy` is a sorted unique
    string list of existing binding capabilities. Phase/archetype are recorded
    independently and never replace or relax activity/risk requirements (risk
    overlays apply at every phase). Profile values are copied into the report
    with canonical field order and no mutation.
  - Risk overlays are explicit small tables for the three keys:
    - `sensitive_data` → mandatory capability `sensitive-data-safeguard`
      (`REQ-RISK-SENSITIVE-DATA`, documented safe-fixture/redaction/restricted-
      access/secret-check policy; provider evidence paths `SECURITY.md`,
      `PRIVACY.md`, `docs/security.md`, `docs/privacy.md`,
      `docs/sensitive-data.md`; manual plan target `docs/sensitive-data.md`).
    - `destructive_operations` → mandatory `destructive-operation-safeguard`
      (`REQ-RISK-DESTRUCTIVE-OPS`, dry-run/scoped authorization/isolated test
      fixture/recovery policy; providers `docs/dry-run.md`, `docs/operations.md`,
      `docs/recovery.md`; manual target `docs/dry-run.md`).
    - `external_consumers` → mandatory `external-consumer-safeguard`
      (`REQ-RISK-EXTERNAL-CONSUMERS`, compatibility/version policy/contract
      checks; providers `docs/compatibility.md`, `docs/versioning.md`,
      `CHANGELOG.md`; manual target `docs/compatibility.md`).
    Each overlay has a focused question and conservative restriction text.
    `present` applies its mandatory safeguard requirement; `absent` records a
    `not_applicable` risk entry and adds no requirement; `unknown` applies the
    requirement as conservative but marks it uncertain, emits a focused
    question and restriction, and never allows a ready verdict.
  - `RequirementSet` structure: `schema_version`, `activity`, normalized
    `profile`, ordered `required[]` (base + activity + risk + existing-policy
    requirements with `id`, `capability`, `mandatory`, `source`
    `"base"|"activity"|"risk:<key>"|"existing-policy"`, `status`
    `present|partial|absent|conflict|unknown`, `reason`, `provider`, `evidence`,
    `uncertain` boolean), `recommended[]` (non-blocking optional capabilities
    with computed status and `blocking: false`), `deferred[]` (unneeded controls
    with reasons) and `not_applicable[]` (absent-risk overlays). Base
    requirements apply to all activities (manifest, test,
    verification-command, secret-safety); activity requirements:
    `investigate_hypothesis` adds experiment-provenance;
    `implement_vertical_slice` adds product-purpose, linter, formatter,
    typecheck and docs-sensor; `release_artifact` adds product-purpose,
    linter, formatter, typecheck, docs-sensor and CI. Existing `policy`
    capabilities are always mandatory (source `existing-policy`) and never
    dropped by activity deferrals; existing providers are preserved.
  - `ReadinessReport` structure: versioned producer identity, `activity`,
    `scope`, normalized `profile`, `requirement_set`, `status`
    `ready|incomplete|blocked`, `gaps[]` (unsatisfied required requirements with
    requirement_id/capability/source/status/reason/blocking true), `optional_gaps[]`
    (non-blocking recommended gaps), `questions[]` (`{risk, question}` for
    unknown risks), `restrictions[]` (`{risk, text}` conservative restrictions),
    `summary` counts, `verification: "unknown"`, `enforcement: "unknown"` and
    `authorization: { execution: false, merge: false }`. Precedence:
    `blocked` when a mandatory requirement is unsatisfied for a risk whose state
    is `present` (missing mandatory safeguard) or when a required status is
    `conflict`; else `incomplete` when any required requirement is not
    `present` or any applicable risk is `unknown`; else `ready`. A missing or
    unknown requirement/safeguard never passes; optional/recommended gaps never
    block; the same project may be ready for one activity and not ready for
    another (for example ready to implement locally while `release_artifact` is
    incomplete for absent CI). Ready is contextual readiness from observation,
    not verification/enforcement, execution or merge authorization.
    `renderReadinessReport` renders deterministic text (activity/status,
    risks/profile, requirement table, gaps/questions/restrictions,
    authorization/verification note); invalid observation/activity/profile or
    invalid `existingPaths` fail closed with clear errors.
- **F1 — planner integration for present risks (`bootstrap-plan.mjs`).**
  - Extend `planBootstrap(observation, { activity, existingPaths, profile })`
    to normalize optional `profile` and include `profile`, `questions[]` and
    `restrictions[]` deterministically in the plan. For every risk whose state
    is `present`, append its risk requirement to `requirements[]` with status
    `present|absent` and emit a deterministic operation before activity
    deferrals: `preserve` the actual provider path when one exists in the
    existing-path evidence, otherwise `add` the overlay's manual target with
    `template: null` and no inline content (immediately for both
    `investigate_hypothesis` and `implement_vertical_slice`, including a
    sensitive exploratory prototype). `unknown` risks emit the focused question
    and conservative restriction without silently creating safeguard files;
    `absent` risks emit nothing. Existing B2/B3 operation summaries for
    `python-empty`, `python-existing-tools` and documented fixtures remain
    unchanged when profile is omitted (default risks are unknown questions only),
    existing providers/knowledge owners stay preserved, and the planner remains
    pure/write-free with no `content`/`apply` key. Extend the renderer with
    deterministic profile/questions/restrictions lines.
  - Add planner tests for default profile questions, present-risk safeguard
    add (research and durable) and preserve (existing provider), unknown/absent
    risk behavior, existing binding policy preservation, deterministic
    repeat/temp-root identity and zero writes; existing B2/B3 tests stay green.
- **F2 — frozen four-project corpus and readiness tests (`readiness-baseline.json`, `bootstrap-readiness.test.mjs`).**
  - Add `scripts/fixtures/readiness-baseline.json` with four discriminating
    Python projects (compact file maps materialized into temp dirs): (1)
    `empty-research` — minimal Python stack, profile phase H0/research/risks all
    absent; (2) `empty-durable` — same empty stack kind, profile phase
    H1/cli/risks all absent; (3) `mature-non-default-toolchain` — existing
    `black`/`pytest` configuration (non-default relative to template ruff/mypy)
    with profile phase H2/library/risks absent; (4) `sensitive-prototype` —
    protective-safe research prototype whose base evidence is complete enough
    that a declared `sensitive_data: "present"` risk is the missing mandatory
    safeguard, with `destructive_operations: "unknown"` and
    `external_consumers: "absent"` and a complete local Python harness. Each
    entry freezes `intent`, `activity`, `profile` and `files`; materialize,
    observe with SPEC-0131 `observe`, and call `planBootstrap` and
    `assessReadiness` (plus relevant unit profiles).
  - Add `bootstrap-readiness.test.mjs` proving: profile validation/defaults
    (missing risk → unknown; invalid values/phase/archetype/schema throw),
    RequirementSet separation required/recommended/deferred/not_applicable and
    sources, tri-state behavior for all three overlays (present absent→blocked;
    absent→not_applicable no requirement; unknown→question/restriction +
    incomplete never ready), readiness status precedence blocked>incomplete>ready,
    missing/partial/conflict/unknown mandatory evidence never ready, present
    provider safeguard yielding ready only with no unknown risks, optional gaps
    never block, existing binding policy preserved (for example hooks required
    for research), existing providers preserved, activity separation (same
    project ready for `implement_vertical_slice` and incomplete for
    `release_artifact` when CI absent), phase/archetype independence (risk
    overlay still applies at H0 and H4), report authorization false /
    verification-enforcement unknown, renderer determinism, purity/source scan
    (no fs/child_process/http/fetch/write APIs), repeat/temp-root deterministic
    and zero repository mutation, invalid observation/profile/activity/
    existingPaths fail closed. Tests also assert the four-project comparison
    table numbers recorded in the evidence document.
- **F3 — deterministic four-project comparison evidence (`docs/evals/bootstrap-readiness.md`).**
  - Record pinned inputs, commands/results, exact profile/requirement/readiness
    outcomes for the four frozen projects, and a deterministic comparison table
    with columns for current full bootstrap (legacy Python template set, 29
    targets / static behavior), static minimal baseline (5 files, 4 capabilities,
    no risk adaptation), and contextual plans/readiness for each of the four
    projects: targets/operations summary, requirements count by source, deferred
    list, unknown requirements/questions, risk safeguards added/preserved,
    readiness status and gaps, authorization/verification note. Explicitly show:
    research vs durable differ; mature non-default toolchain preserves
    black/pytest and adds no conflicting defaults; sensitive prototype gets
    immediate safeguards even for exploratory activity; no unnecessary files
    (no canonical docs tree/stubs); deferred and unknown requirements are
    explained. Record limitations/unknowns (Python-first proof, deterministic
    counts not behavioral rates, configured/observed not verified/enforced, no
    paid draws, no latency/first-task claim) and add a short B4 extension note to
    `docs/evals/bootstrap-plan.md`.
  - No paid draws, no new eval assertion/matcher/flag/store change, no
    SKILL.md/template/controlled-language change, no apply/write path, no new
    runtime dependency, no tag.

**Blast radius.** One new pure readiness module, one new readiness test, one
new frozen fixture JSON, additive planner extension + planner test updates, two
evidence docs and this spec. No change to `harness-state.mjs`, observation
fixtures, legacy `stateOf`, SKILL.md, templates, controlled-language corpus,
loader, gate/collector/pdlc, historical/E3 evidence, or any runtime dependency.

## Non-Goals

- B5 bounded provisioning/apply/approval/rollback or B6 operational engineering;
  no write or plan-application path, no model self-approval.
- Broad archetype/deployment policy expansion, recursive monorepo component
  logic, Rust/TS alerts, a generic policy engine/DSL/schema library, daemon/MCP/
  agent host or paid behavioral evaluation.
- Replacing existing providers, binding policy, docs/config owners or changing
  B1 observation/B2-B3 knowledge outputs beyond additive profile/risk fields.

## Flow

1. Implement `bootstrap-readiness.mjs` profile validation, overlays,
   RequirementSet/Gap/ReadinessReport and renderer; add frozen four-project
   fixture and readiness tests.
2. Extend `bootstrap-plan.mjs` with profile normalization, present-risk
   safeguard operations and questions/restrictions; update planner tests and
   renderer without changing existing operation summaries.
3. Run the four-project comparison, write `docs/evals/bootstrap-readiness.md`
   and the `docs/evals/bootstrap-plan.md` note; run gates, independent review,
   verify and merge.

## Acceptance Criteria

1. Pure `bootstrap-readiness.mjs` exports the versioned profile/risk/readiness
   contract: `ProjectProfile` defaults/normalization treats missing risks as
   `unknown` and rejects invalid values; three tri-state risk overlays
   (sensitive data, destructive operations, external consumers) map to explicit
   mandatory safeguards/questions/restrictions; `RequirementSet` separates
   required/recommended/deferred/not_applicable with sources; `Gap` and
   `ReadinessReport` are deterministic, fail-closed and contain no apply/write/
   inline-content action.
2. Readiness precedence is `blocked` for unsatisfied mandatory safeguard on a
   `present` risk or required conflict, `incomplete` for other unsatisfied
   required conditions or unknown risk, `ready` only when all required
   conditions are present and no unknown risk; unknown/absent required evidence
   never passes; optional/recommended gaps never block; questions/restrictions
   appear for unknown risks; `authorization.execution=false`,
   `authorization.merge=false`, verification/enforcement remain `unknown`; the
   same project can be ready for `implement_vertical_slice` and incomplete for
   `release_artifact`; existing binding policy and providers are preserved.
3. Planner integration includes deterministic `profile`, `questions[]` and
   `restrictions[]`; a `present` risk appends its requirement and emits
   preserve/add safeguard operations immediately even for exploratory
   `investigate_hypothesis` (sensitive prototype target `docs/sensitive-data.md`,
   `template: null`, no inline content); existing providers are preserved;
   `unknown` risks add question/restriction without silent safeguard writes;
   omitted-profile B2/B3 fixture summaries stay unchanged; planner remains pure
   and write-free.
4. Frozen `readiness-baseline.json` has the four discriminating projects and
   `bootstrap-readiness.test.mjs` covers profile validation/defaults, all
   overlays/states, precedence, no false ready, optional gaps, binding policy,
   provider preservation, activity/phase/archetype separation, authorization/
   verification flags, renderer determinism, purity/path validation/zero
   mutation and comparison numbers; `docs/evals/bootstrap-readiness.md` records
   commands/results, exact four-project requirements/operations/readiness
   comparison against full (29-target) and static-minimal (5-file/4-capability)
   baselines, deferred/unknown explanations and limitations (no paid draws or
   rate claim); `docs/evals/bootstrap-plan.md` carries the B4 note.
5. All listed tests/gates including bootstrap scripts, `validate-skills`,
   `eval.mjs check`, sensor parity, evidence check and `spec-check` pass; only
   declared files change; no SKILL/template/controlled-language/history/E3
   edits; no paid draws.

## Open Questions

- Provider evidence for risk safeguards is path-based in this proof; semantic
  review of safeguard content and arbitrary host policy formats wait for later
  slices.
- Which additional archetypes/activities need distinct requirements beyond the
  three activities and three overlays is deferred until a real consumer
  requires them; no broad expansion here.

## Prompt Notes

- Requirements: pure versioned `bootstrap-readiness.mjs` with profile/risk
  overlays/RequirementSet/Gap/ReadinessReport/renderer; fail-closed precedence
  and authorization false/verification-enforcement unknown; planner profile/
  risk safeguard integration; frozen four-project fixture/tests; deterministic
  comparison evidence vs full/static-minimal/contextual; no paid draws/writes/
  new deps; no SKILL/template/controlled-language edits.
- Entities: ProjectProfile, Risk overlay, tri-state present/absent/unknown,
  RequirementSet, Gap, ReadinessReport, status ready/incomplete/blocked,
  safeguards, existing binding policy, phase/archetype/activity independence.
- Approach: explicit overlay table + pure evaluators + readiness report;
  fixture/tests; additive planner hook via present-risk ops; compute comparison;
  evidence + gates/review/merge.
- Structure: `skills/bootstrap-project-harness/scripts/{bootstrap-readiness.mjs,
  bootstrap-readiness.test.mjs,bootstrap-plan.mjs,bootstrap-plan.test.mjs,
  fixtures/readiness-baseline.json}`, `docs/evals/{bootstrap-readiness.md,
  bootstrap-plan.md}`, this spec.
- Norms: stdlib-only Node ESM, deterministic ordering, English, no unsupported
  measurements/rates, unknown stays unknown.
- Safeguards: never write/apply/edit repository during planner/readiness; never
  execute repo scripts/network; never replace existing providers/binding policy/
  docs owners; never let unknown/absent required evidence pass; never treat
  readiness as authorization; no SKILL/template/controlled-language/history/E3
  or runtime dependency changes; no paid draws.
- Tests: bootstrap scripts tests, validate-skills, eval check, sensor parity,
  check-evidence, spec-check.

## Results

Implemented 2026-12-16 with no paid draws. Added pure
`bootstrap-readiness.mjs` (versioned `ProjectProfile` validation/defaults,
tri-state `present|absent|unknown` overlays for sensitive data/destructive
operations/external consumers, `RequirementSet` required/recommended/deferred/
not_applicable with sources, `Gap`/fail-closed `ReadinessReport` precedence
blocked>incomplete>ready, questions/restrictions, `authorization` false and
verification/enforcement `unknown`, deterministic renderer; no I/O/writes/
inline content/apply/policy engine/dependency). Extended `bootstrap-plan.mjs`
with normalized `profile`, deterministic `questions`/`restrictions` and immediate
present-risk preserve/add safeguard operations (sensitive prototype add
`docs/sensitive-data.md` for exploratory and durable plans, existing provider
preserved, unknown risks question/restriction without silent writes, omitted
profile keeps B2/B3 summaries). Added frozen `readiness-baseline.json` with four
projects (`empty-research`, `empty-durable`, `mature-non-default-toolchain`,
`sensitive-prototype`) and 8 readiness tests + 3 planner tests proving profile
validation/defaults, all overlays/states, precedence, no false ready, optional
gaps, binding policy, provider preservation, activity/phase/archetype
independence, authorization/verification flags, purity/refusal/determinism/zero
mutation and exact comparison numbers. `docs/evals/bootstrap-readiness.md`
records exact commands/results (72 bootstrap tests, validate-skills, eval check,
sensor parity, check-evidence, spec-check), readiness outcomes, comparison vs
the 29-target current-full and 5-file/4-capability static-minimal baselines,
deferred/unknown explanations and limitations; `docs/evals/bootstrap-plan.md`
notes the additive B4 extension. Only declared files changed; no SKILL/template/
controlled-language/history/E3 edits and no paid draws.
