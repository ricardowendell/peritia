---
id: SPEC-0132
title: Bootstrap planner produces minimal activity-aware plan-only proposals
status: implemented
priority: P0
task: TASK-156
milestone: V2.2.0
capabilities:
  - pipeline
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-156 - bootstrap-produce-minimal-activity-aware-plan-only-bootstrap-plans.md
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.2.0.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0131-bootstrap-baseline-inventory.md
  - docs/evals/bootstrap-baseline.md
  - skills/bootstrap-project-harness/templates/
related_decisions:
  - ADR-0004
depends_on: []
blocks: []
files:
  - skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-plan.test.mjs
  - skills/bootstrap-project-harness/scripts/fixtures/plan-baseline.json
  - docs/evals/bootstrap-plan.md
  - docs/specs/active/SPEC-0132-bootstrap-minimal-plan.md
tests:
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0132-bootstrap-minimal-plan.md
---

# SPEC-0132: Bootstrap planner produces minimal activity-aware plan-only proposals

> **M2 second slice (B2, issue #49).** Groomed 2026-12-16 under active horizon
> `V2.2.0` (capabilities `pipeline`, `evals`), after SPEC-0131 merged. Pure
> plan-only, deterministic, no paid draws, no apply/write path, no template or
> SKILL.md change. Python-first proof; rules stay stack-agnostic in shape so TS
> provider mapping can follow without redesign.

## Purpose

B1 now exposes a pure `RepositoryObservation`, but it deliberately does not
decide what a project needs. This slice adds the smallest activity-aware planner
that consumes that observation and proposes a bounded plan without writing any
files: the same empty Python stack must produce materially different minimal
plans for `investigate_hypothesis` (exploration) and `implement_vertical_slice`
(durable implementation), preserving existing provider choices and recording
explicit deferrals. The planner produces a versioned JSON plan plus a small
renderer and proves the comparison deterministically; apply/provisioning stays
B5.

## Scope

- **F0 — pure planner and plan contract.**
  - Add `skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs` exporting
    `PLAN_SCHEMA_VERSION = "1.0.0"`, `PLANNER`, `ACTIVITIES`,
    `planBootstrap(observation, { activity })` and `renderBootstrapPlan(plan)`
    (plus any small pure helpers used by tests). It consumes the SPEC-0131
    observation shape (`schema_version` 1.0.0, readable true, stack supported
    for this slice: Python) and performs no filesystem/child-process/network
    access, no writes and no apply operation.
  - Plan JSON has deterministic field order and fields: `schema_version`,
    `producer {name,version}`, `activity`, `scope`, `stack`,
    `input_observation_digest` (sha256 canonical observation), ordered
    `requirements[]` (`id`, `capability`, `mandatory`, `status`, `reason`,
    `operation_refs[]`), ordered `operations[]` (`id`, `kind`
    `preserve|add|merge|defer|verify`, `capability`, `target`, `template`,
    `provider`, `evidence`, `requirement_refs[]`, `reason`), `deferred[]`
    (`operation_id`, `capability`, `reason`) and `verification[]`
    (`operation_id`, `command`, `requirement_refs[]`, `purpose`), plus
    `summary` counts. No inline generated file content and no write/apply field.
  - Template-backed operations reference existing repository template fragments
    by path (e.g. `skills/bootstrap-project-harness/templates/python/pyproject.toml.template`,
    `.python-version.template`, `justfile.template`, `docs_check.py`,
    `.gitignore.template`, `README.template`, `AGENTS.md.template`); tests prove
    every non-null template path exists. Intent-specific content with no
    shipped fragment (first experiment/behavioral test) is a manual `add`
    operation with `template: null` and no inline content; tests assert no
    content field and no writes.
  - Rules use explicit small activity tables (no policy DSL/engine):
    - `investigate_hypothesis`: mandatory manifest (manifest + interpreter
      pin), test/experiment behavioral check, verification command, secret
      safety, minimal experiment provenance/notes; defers linter, formatter,
      typecheck, docs-sensor, hooks, CI, full product suite, architecture docs.
    - `implement_vertical_slice`: mandatory manifest, behavioral test,
      verification command, secret safety, product purpose/AGENTS routing,
      linter, formatter, typecheck, docs-sensor; defers hooks, CI, full product
      suite, architecture docs.
    - Existing observed providers/policy are preserved via `preserve`
      operations; a non-default/competing toolchain prevents adding a
      conflicting default provider for missing related tool capabilities (they
      are deferred with a named reason). Existing files are not overwritten.
  - `renderBootstrapPlan(plan)` renders deterministic human-readable text
    (activity/scope/observation digest, operations, deferred, verification) with
    no writes; `planBootstrap` throws clear errors for invalid activity,
    unreadable/ambiguous observation or unsupported stack.
- **F1 — frozen fixtures and tests.**
  - Add `skills/bootstrap-project-harness/scripts/fixtures/plan-baseline.json`
    with compact file-map fixtures: `python-empty` (manifest-only empty Python
    stack), `python-existing-tools` (existing black + pytest providers), and
    optional `python-complete` reuse baseline for preservation; materialize in
    temp dirs, observe with SPEC-0131 `observe`, and run `planBootstrap`.
  - Add `bootstrap-plan.test.mjs` proving: schema/version/determinism across
    repeats and temp roots; tenure of one `BootstrapPlan` per activity; research
    vs durable on the same observation differ materially (required controls,
    merge/add/preserve/defer/verify operations, AGENTS routing, lint/format/
    typecheck/docs sensor deferred vs required); all template refs exist; no
    inline content/apply/write path/no tree mutation; existing black/pytest
    preserved and no conflicting default added; invalid inputs fail closed;
    renderer stable and content-free of writes; static/current comparison
    numbers match the evidence table.
- **F2 — deterministic evidence.**
  - `docs/evals/bootstrap-plan.md` records commands/results, fixture definitions,
    per-activity requirement/operation/deferred/verification tables, exact
    counts for current full bootstrap template set vs static minimal baseline vs
    contextual plans on sparse/existing-tool fixtures, and limitations/unknowns.
    No paid draws, no behavioral-rate or time-to-first-task claim.

**Blast radius.** One pure planner module, one new test, one fixture JSON, one
evidence doc and this spec. No change to `harness-state.mjs` (reuses exported
`observe`), existing templates, `SKILL.md`, controlled-language arms, eval
harness, gate/collector, pdlc or historical/E3 evidence; no new dependency.

## Non-Goals

- Applying/writing plans, preimage/approval/rollback or B5 provisioning; no
  `apply` command or file mutation.
- General policy DSL/engine, JSON Schema dependency, daemon/MCP/agent host,
  recursive monorepo map, provider expansion/Rust (#35), or TS provider mapping
  in this Python-first proof.
- Editing existing templates or generating inline file content; default
  template replacement or first-task/latency claims.
- Paid behavioral evaluation or changes to B0/B1 frozen baseline evidence.

## Flow

1. Implement the pure planner over SPEC-0131 observations with two explicit
   activity rule tables and deterministic operations/renderer.
2. Add compact plan fixtures/tests covering the same-stack intent delta,
   preservation, template existence, no inline content, purity/determinism and
   invalid-input refusal.
3. Compute the deterministic full-vs-static-vs-contextual comparison and write
   `docs/evals/bootstrap-plan.md`; run gates; independent review; verify/merge.

## Acceptance Criteria

1. `bootstrap-plan.mjs` exports the versioned planner with two activities,
   deterministic `BootstrapChangePlan` JSON (requirements, ordered operations
   with `preserve|add|merge|defer|verify`, deferred, verification, summary,
   observation digest) and deterministic text renderer; no apply/write/content
   field, no I/O/network/child process, no policy DSL/dependency.
2. Same `python-empty` observation yields materially different justified plans:
   research defers lint/format/typecheck/docs-sensor/product/architecture and
   requires experiment provenance; durable requires lint/format/typecheck/
   docs-sensor + AGENTS product routing; operations/deferrals/verification
   differ and all non-null templates resolve to existing repository fragments.
3. Existing providers are preserved (`python-existing-tools` black + pytest emit
   `preserve`, no conflicting default provider added; missing related tools are
   deferred with reason); operations are ordered/deterministic, repeat/temp-root
   identical, template null only for manual content with no inline content, and
   no tree mutation occurs.
4. `bootstrap-plan.test.mjs` covers schema/version, both activities, intent
   delta, preservation, template existence, determinism, invalid activity/
   observation/stack refusal, renderer stability and the evidence comparison
   numbers; `docs/evals/bootstrap-plan.md` records exact commands/counts and
   limitations (no paid draws/rates).
5. `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`,
   `validate-skills`, `eval.mjs check --root skills`, `check-sensor-parity`,
   `check-evidence` and `spec-check` pass; only declared files change; no
   SKILL.md/templates/controlled-language/history/E3 edits; no paid draws.

## Open Questions

- None blocking for B2 plan-only. TS provider mapping, B3 progressive docs,
  B4 readiness/risk and B5 apply remain later slices.

## Prompt Notes

- Requirements: pure versioned activity-aware plan-only planner + renderer for
  `investigate_hypothesis` and `implement_vertical_slice` consuming SPEC-0131
  observation; Python-first fixtures; preserve existing providers/policy;
  explicit deferrals; template-path refs/no inline content; deterministic
  comparison evidence; no apply/write/paid draws.
- Entities: ProjectActivity, Capability, Provider, Requirement, Change plan,
  BootstrapChangePlan, preserve/add/merge/defer/verify, deferred, verification.
- Approach: activity rule tables + provider/observation mapping → ordered
  operations/renderer → fixtures/tests → deterministic comparison doc → gates.
- Structure: `skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs`,
  `bootstrap-plan.test.mjs`, `scripts/fixtures/plan-baseline.json`,
  `docs/evals/bootstrap-plan.md`, this spec.
- Norms: stdlib-only Node ESM; deterministic JSON/text ordering; English; no
  unsupported measurements/rates; unknown stays unknown.
- Safeguards: never write/apply/edit repository; never execute repo scripts/
  network; never replace existing providers; never edit templates/SKILL.md/
  controlled-language/eval harness/history; no paid draws.
- Tests: bootstrap scripts tests, validate-skills, eval check, sensor parity,
  check-evidence, spec-check.

## Results

Implemented 2026-12-16 with no paid draws. Added pure
`bootstrap-plan.mjs` (versioned deterministic `BootstrapChangePlan` JSON,
explicit two-activity rule tables, preserve/add/merge/defer/verify operations,
deferred/verification summaries, renderer; no I/O/write/apply/content/policy
DSL/dependency), the compact `plan-baseline.json` fixtures and 6 planner tests.
On the same `python-empty` observation, research vs durable produced materially
different plans (5 vs 9 requirements; summaries `1/5/0/8/1` vs `1/7/1/4/2`;
research defers lint/format/typecheck/docs-sensor/product/architecture while
durable merges the pyproject template, adds docs sensor and AGENTS routing).
`python-existing-tools` preserved manifest/pytest/black (`preserve 3`), added
no conflicting pyproject template, and deferred missing linter/typecheck with a
named reason. Deterministic full-template (29 paths) vs static minimal (5 files)
vs contextual comparison and limitations are recorded in
`docs/evals/bootstrap-plan.md`. All 55 bootstrap script tests, validate-skills,
eval check, sensor parity, check-evidence and spec-check pass; only declared
files changed with no SKILL.md/templates/controlled-language/history/E3 edits.
