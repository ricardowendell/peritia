---
id: SPEC-0133
title: Progressive documentation discovers existing paths and creates only triggered minimal docs
status: implemented
priority: P0
task: TASK-157
milestone: V2.3.0
capabilities:
  - pipeline
  - evals
created_at: 2026-12-16
updated_at: 2026-12-16
source_docs:
  - backlog/tasks/task-157 - bootstrap-progressive-documentation-and-loaded-doc-boundary.md
  - docs/strategy/v2/bootstrap-capability-reference.md
  - docs/decisions/ADR-0004-bootstrap-observation-plan-boundary.md
  - docs/milestones/V2.3.0.md
  - docs/glossary.md
  - docs/specs/SPEC-0103-loaded-documents-carry-decisions.md
  - docs/specs/active/SPEC-0132-bootstrap-minimal-plan.md
  - docs/evals/bootstrap-plan.md
related_decisions:
  - ADR-0004
depends_on: []
blocks: []
files:
  - skills/bootstrap-project-harness/SKILL.md
  - skills/bootstrap-project-harness/templates/AGENTS.md.template
  - skills/bootstrap-project-harness/templates/architecture.md.template
  - skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs
  - skills/bootstrap-project-harness/scripts/bootstrap-plan.test.mjs
  - skills/bootstrap-project-harness/scripts/template-parity.test.mjs
  - skills/bootstrap-project-harness/scripts/fixtures/plan-baseline.json
  - docs/analysis/controlled-language/arms/10-bootstrap-project-harness-15.json
  - docs/evals/controlled-language.md
  - docs/evals/bootstrap-plan.md
  - docs/evals/bootstrap-docs.md
  - scripts/lib/controlled-language-screen.test.mjs
  - docs/specs/active/SPEC-0133-progressive-documentation.md
tests:
  - node --test skills/bootstrap-project-harness/scripts/*.test.mjs
  - node --test scripts/lib/controlled-language.test.mjs
  - node --test scripts/lib/controlled-language-screen.test.mjs
  - node scripts/check-controlled-language.mjs docs/analysis/controlled-language
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0133-progressive-documentation.md
---

# SPEC-0133: Progressive documentation discovers existing paths and creates only triggered minimal docs

> **M2 continuation B3 (issue #50).** Groomed 2026-12-16 under active horizon
> `V2.3.0` (capabilities `pipeline`, `evals`), folding the parked `SPEC-0103`
> loaded-document boundary (`TASK-133` is `Won't Do`). Deterministic, no paid
> draws, no write/apply path, no new dependency or framework. Python-first proof
> reuses the frozen B1 observation and B2 planner.

## Purpose

The current bootstrap skill still makes the full canonical docs tree and
skipped-question stubs mandatory, even when a project only needs to investigate
a hypothesis or take one durable step. The B2 planner references templates but
does not understand existing knowledge paths or artifact triggers. This slice
makes documentation progressive in incremental mode: discover actual existing
paths and owners before creating anything, generate only triggered minimal
`README.md`/`AGENTS.md` content from observed commands and decisions, never
create canonical trees, empty stubs or invented product direction, and keep
loaded documents to accepted constraints with tool-owned thresholds. It also
folds the parked SPEC-0103 loaded-document boundary into the same change.

## Scope

- **F0 — incremental documentation mode in the skill.**
  - Extend `skills/bootstrap-project-harness/SKILL.md` with an explicitly
    delimited **Incremental documentation mode**. The existing full-bootstrap
    steps stay documented; in incremental mode they are overridden by this
    section. In incremental mode the agent discovers existing knowledge paths
    and owners before writing any file; preserves existing product, architecture,
    tracker, decision and configuration owners without moving, splitting or
    duplicating them; creates no canonical `docs/` tree, no leaf README seeds
    and no placeholder stubs; and creates only artifacts triggered by the
    current activity or an applicable risk.
  - Activity triggers: `investigate_hypothesis` keeps experiment provenance in
    the existing or minimal `README.md` and requires no PDLC directory tree
    (`docs/pipeline.md`, `docs/WORKFLOW.md`, specs/prompts/inbox/backlog/
    experience/system or ADR directories stay on demand); `implement_vertical_slice`
    writes a minimal `README.md` and minimal `AGENTS.md` from observed commands
    and decisions when missing. ADR, product, architecture, spec, prompt,
    inbox, backlog, experience and system documents are created only when
    existing knowledge or an operator-decided artifact triggers them. No
    hypothesis, candidate or preference is written into a loaded document as a
    rule, and no PDLC or agent host is required.
  - Minimal `README.md`/`AGENTS.md` content comes only from observed commands
    and operator decisions; never invent product direction, duplicate policy
    values or write placeholder acceptance. Unanswered interview topics are
    omitted and reported as open questions instead of stub files.
  - Add the loaded-document rule to the incremental/always-loaded guidance,
    carrying parked SPEC-0103: `.opencode/opencode.json` continues loading
    `docs/architecture.md` and `docs/principles/design.md`; only `confirmed` or
    `accepted` statements belong in a loaded document; a hypothesis or candidate
    lives in an unloaded document; thresholds are owned by tool configuration.
- **F1 — loaded-doc template boundary.**
  - Rewrite `templates/architecture.md.template` so it has exactly two binding
    sections — **Accepted constraints (binding)** and **Recommendations (not
    binding)** — with no entry outside them; remove the Size Limits table and
    every numeric threshold (`warn 60`, `warn 200`, `error 4`, `error 10`);
    point at the tool configuration that owns thresholds; every recommendation
    names the condition that promotes it to a constraint.
  - Extend `templates/AGENTS.md.template` to state which two documents
    `.opencode/opencode.json` loads and that only `confirmed` or `accepted`
    rules belong in a loaded document, keeping existing placeholders and the
    rendered-document invariants intact. `.opencode/opencode.json` itself is
    unchanged; no loader change and no new check/sensor.
  - Add deterministic template invariants to `template-parity.test.mjs` for the
    two-section architecture shape, absent thresholds/tool-config pointer,
    promotion condition, and loaded-document rule, with a mutation proof.
- **F2 — pure planner knowledge discovery and artifact triggers.**
  - Extend `skills/bootstrap-project-harness/scripts/bootstrap-plan.mjs` (still
    pure: no filesystem/child-process/network access, no writes, no inline
    content or apply field, no new dependency) with exported small
    discovery/trigger tables and a deterministic `knowledge` section in the
    versioned plan. `planBootstrap(observation, { activity, existingPaths })`
    accepts an optional sorted list of existing relative paths (when omitted it
    derives known paths only from observation `path:`/`file:` evidence) and
    produces:
    - discovered role owners for existing knowledge paths with precedence for
      actual paths (root `README.md`, root `AGENTS.md`, architecture
      `*architecture.md` such as `ARCHITECTURE.md`/`docs/architecture.md`,
      ADR/decision folders `docs/adr/`/`docs/decisions/` or `ADR-*` files,
      product, backlog, inbox, specs, prompts, experience, system and
      configuration paths);
    - an ordered `artifacts[]` table with `role`, canonical `path`, `state`
      (`preserve|add|not_needed`), `activity_required`, `trigger`, `owner_path`
      and `reason`. Existing owners are always `preserve` with their actual path,
      required missing README/AGENTS are `add` using the existing templates, and
      every other un-triggered document is `not_needed` with an explicit reason
      (no canonical tree/stub creation). When existing knowledge already
      satisfies the role, no add/merge operation is emitted for it.
    - `stubs_created: []` / explicit zero-stub indicator, and no operations
      targeting canonical docs-tree paths that are not triggered.
  - Keep B2 operation summaries/order/content unchanged for `python-empty` and
    `python-existing-tools`; the new `knowledge` section is additive and the
    existing renderer gains a deterministic Knowledge listing. Existing B2
    operation counts/summaries for those fixtures remain valid.
  - Extend `scripts/fixtures/plan-baseline.json` with a frozen
    `python-existing-docs` fixture (existing product/README/AGENTS/architecture/
    ADR/docs paths plus technical files) and a sparse research variant; add
    `bootstrap-plan.test.mjs` coverage proving: existing-path discovery and
    owner preservation with noncanonical paths (`ARCHITECTURE.md`, `docs/adr/`),
    no canonical duplicate/`docs/` tree/stub operations, research vs durable
    triggers differ appropriately, existing README/AGENTS yield no add when
    present, deterministic repeat/temp-root identical output and zero tree
    mutation, all non-null templates exist, and renderer includes knowledge.
- **F3 — controlled-language refresh and deterministic evidence.**
  - Because `SKILL.md` changes, refresh controlled-language arm record
    `docs/analysis/controlled-language/arms/10-bootstrap-project-harness-15.json`
    to the new `sourceSha256`, append the new incremental-mode sentences/records
    consistently to source obligations and arms B/C/D, relocate existing source
    obligation line spans to the current file, and keep the validator green
    (`check-controlled-language`, controlled-language tests). Do not alter the
    historical 2026-11-28 paid-screen result; update the current-checkout corpus
    `treeHash` note in `docs/evals/controlled-language.md` and the matching
    assertion in `scripts/lib/controlled-language-screen.test.mjs`.
  - Add `docs/evals/bootstrap-docs.md` recording the pinned inputs/commands,
    fixture and knowledge discovery/preservation tables, artifact triggers,
    template/loaded-doc deterministic checks, controlled-language hash move,
    limitations/unknowns, and explicit no-paid-draws/no-behavioral-rate statement.
    Add a short cross-reference note in `docs/evals/bootstrap-plan.md` that B3
    extends the plan with `knowledge` without changing B2 operation counts.
  - No paid draws, no new eval assertion/matcher/flag, no eval-harness/store
    change, no template replacement, no SKILL.md full-mode deletion, no PDLC/
    NSDH dependency.

**Blast radius.** The bootstrap skill instruction, two templates, the pure
planner/tests/fixture, one controlled-language arm + current hash note/test,
two evidence documents and this spec. No change to `harness-state.mjs`,
legacy `stateOf`, observation fixtures, full-mode technical steps, templates
other than those two, `templates/.opencode/opencode.json`, gate/collector/pdlc,
historical/E3 evidence, or any runtime dependency.

## Non-Goals

- B4 risk overlays/readiness, B5 provisioning/apply or B6 operational
  engineering; no write/apply/approval/rollback path.
- Replacing existing docs, trackers, ADR conventions or tool configs; no
  automatic splitting/migration of existing docs; no universal architecture,
  mandatory PDLC/NSDH/agent host or mandatory spec/prompt documents.
- A new loader, runtime docs sensor, schema library, policy DSL, dependency or
  paid behavioral evaluation. The loader file list is unchanged.

## Flow

1. Add the incremental documentation mode and loaded-document rule to
   `SKILL.md`; rewrite the architecture/AGENTS template boundaries and their
   deterministic invariant tests.
2. Extend the pure planner with knowledge discovery/artifact triggers and add
   fixtures/tests without changing B2 operations for existing fixtures.
3. Refresh controlled-language arm #10 and current corpus hash note/test; keep
   the validator and historical screen intact.
4. Record `docs/evals/bootstrap-docs.md`, run all gates, independent review,
   verify and merge.

## Acceptance Criteria

1. `SKILL.md` documents an incremental documentation mode that discovers and
   preserves existing knowledge paths/owners, creates no canonical docs tree,
   leaf README seeds or placeholder stubs, triggers only activity/risk-needed
   artifacts, keeps minimal README/AGENTS from observed commands/decisions,
   avoids invented product facts and forced PDLC, and states the loaded-doc
   rule (accepted/confirmed only; hypotheses/candidates unloaded; tool config
   owns thresholds).
2. `architecture.md.template` has exactly the two rule sections (accepted
   constraints binding; recommendations not binding) with no entry outside
   them, no numeric threshold prose (`warn 60`, `warn 200`, `error 4`,
   `error 10` absent), a tool-configuration pointer and a promotion condition;
   `AGENTS.md.template` states the two loaded documents and that only
   `confirmed`/`accepted` content belongs there; template-parity tests prove
   these invariants including a mutation failure; `.opencode/opencode.json` and
   other templates are unchanged.
3. Pure `bootstrap-plan.mjs` adds deterministic `knowledge` discovery/artifact
   triggers to the versioned plan (`existing` owner paths, `artifacts[]` with
   preserve/add/not_needed states, reasons, zero stubs, deterministic renderer)
   with no I/O/write/apply/content/dependency; existing paths are preserved
   (`ARCHITECTURE.md`, `docs/adr/`, existing README/AGENTS), no canonical
   duplicate or un-triggered docs operations are emitted, existing knowledge
   yields no doc add, B2 summaries for existing fixtures are unchanged, and
   `python-existing-docs`/research fixtures prove the behavior with zero tree
   mutation.
4. Controlled-language arm #10 matches the new `SKILL.md` hash and appended
   incremental-mode obligations/arms, its validator and controlled-language tests
   pass, the current corpus hash note/assertion matches the checkout, and the
   historical paid-screen result is not rewritten. `docs/evals/bootstrap-docs.md`
   records the deterministic fixture/knowledge/template/controlled-language
   evidence, commands/results and limitations (no paid draws or behavioral-rate
   claim); `docs/evals/bootstrap-plan.md` notes the additive B3 extension.
5. All listed tests/gates including bootstrap scripts, controlled-language
   tests/CLI, `validate-skills`, `eval.mjs check`, sensor parity, evidence check
   and `spec-check` pass; only declared files change; no SKILL full-mode removal
   or legacy/observation/history/E3 edit; no paid draws.

## Open Questions

- When a noncanonical existing document is loaded by a host config other than
  `.opencode/opencode.json`, the rule applies to the actual loaded path, but
  discovery of arbitrary host config schemes is left to a later slice.
- Whether the incremental mode becomes the default after B4 is a later decision
  requiring evidence; this slice keeps full-bootstrap mode documented and
  incremental mode explicit.

## Prompt Notes

- Requirements: incremental documentation section + loaded-doc rule in
  `SKILL.md`; two-section architecture template and loaded-doc statement in
  AGENTS template with parity tests; pure planner `knowledge` discovery/triggers
  and fixtures/tests; controlled-language arm #10 + corpus hash refresh;
  deterministic evidence doc; no paid draws/writes/new deps.
- Entities: Knowledge path/owner, Artifact trigger, minimal README/AGENTS,
  loaded document, accepted constraint, recommendation promotion condition,
  `BootstrapChangePlan.knowledge`.
- Approach: add conditional instructions without deleting full mode; classify
  template entries and remove thresholds; extend planner via explicit
  role/trigger tables; update fixture/tests; refresh arm record deterministically
  and verify; record evidence; gates/review/merge.
- Structure: `skills/bootstrap-project-harness/{SKILL.md,templates/*,scripts/*}`,
  controlled-language arm #10 + evidence/test, `docs/evals/bootstrap-docs.md`
  and this spec.
- Norms: stdlib-only Node ESM, deterministic ordering, English, no unsupported
  measurements/rates, unknown stays unknown.
- Safeguards: never write/apply/edit repository during planner; never execute
  repo scripts/network; never replace existing docs/providers/config owners;
  never delete legacy/full-mode behavior, observation contract or historical
  screen; no PDLC/NSDH dependency; no paid draws.
- Tests: bootstrap scripts tests, controlled-language tests/CLI, validate-skills,
  eval check, sensor parity, check-evidence, spec-check.

## Results

Implemented 2026-12-16 with no paid draws. `SKILL.md` gained the incremental
documentation mode (existing knowledge path/owner discovery and preservation,
no canonical tree/leaf seeds/stubs, activity/risk triggers, minimal
README/AGENTS from observed facts, loaded-document accepted/confirmed rule,
tool-owned thresholds, no forced PDLC) while keeping full-bootstrap steps.
`architecture.md.template` now has exactly the accepted-constraints and
recommendations sections with no threshold table and a tool-config pointer;
`AGENTS.md.template` names the two loaded documents and restricts them to
confirmed/accepted rules; template-parity tests assert these invariants with
mutation proofs. The pure `bootstrap-plan.mjs` plan gained a deterministic
`knowledge` section (`existing_paths`, role `discovered` owners, fixed-order
`artifacts[]` with preserve/add/not_needed rules, zero stubs, template path
refs, renderer Knowledge/Stubs output) consuming optional `existingPaths` plus
observation evidence; the frozen `plan-baseline.json` added
`python-research-existing-docs` and `python-existing-docs` and 9 planner tests
prove noncanonical owner preservation (`ARCHITECTURE.md`, `docs/adr`), no
duplicate/tree/stub operations, intent-specific triggers, zero writes and B2
summary stability. Controlled-language arm #10 was refreshed to the new source
hash and 12 appended incremental-mode obligations/arms while the historical
paid-screen result stayed intact; the current corpus `treeHash` is
`b0a603e9…`. Deterministic evidence is `docs/evals/bootstrap-docs.md` (61
bootstrap tests, 17+29 controlled-language tests, CLI 12 cases/0 findings,
validate-skills, eval check, sensor parity, check-evidence and spec-check all
green; no behavioral-rate claim).
