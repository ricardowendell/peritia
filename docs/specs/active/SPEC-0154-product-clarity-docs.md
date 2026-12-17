---
id: SPEC-0154
title: The README and capability value sheets state the delivered Peritia outcomes without historical drift
status: implemented
priority: high
task: TASK-176
milestone: V2.12.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-176 - docs-align-the-README-and-capability-value-sheets-with-delivered-V2-capabilities.md
  - https://github.com/ricardowendell/peritia/issues/83
  - https://github.com/ricardowendell/peritia/issues/90
  - docs/decisions/ADR-0001-peritia-identity.md
  - docs/evals/coverage.md
  - docs/roadmap.md
  - docs/cli.md
  - README.md
related_decisions:
  - docs/decisions/ADR-0001-peritia-identity.md
depends_on:
  - SPEC-0152-architecture-core-baseline
blocks: []
files:
  - README.md
  - docs/README.md
  - docs/capabilities.md
  - docs/integrations/opencode.md
  - docs/specs/active/SPEC-0154-product-clarity-docs.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0154-product-clarity-docs.md
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0154: The README and capability value sheets state the delivered Peritia outcomes without historical drift

> **H1 product clarity / truth-in-documentation slice derived from the
> 2026-12-17 critical review.** Ready for the active `V2.12.0` H1 horizon.
> Docs-only: no code, metadata engine, policy, historical evidence rewrite or
> release change.

## Purpose

The repository's technical implementation has advanced through V2.10/V2.11
(CLI0–CLI3, verified review/spec/implementation contracts, decision/frontier/
domain projections and evaluation evidence), while `README.md` still presents
the V1.0 baseline as current and says V2 proposals are not implemented. The
first consumer experience also emphasizes a prescriptive internal pipeline
instead of outcomes, first useful result, capability evidence/limitations and
graduated adoption. This slice makes the public documentation truthful,
outcome-oriented and consistent with the delivered behavior and concrete
evidence drift.

## Scope

- **F0 — README product narrative (`README.md`).** Rewrite the opening path
  around what a consumer needs to decide: Why Peritia? → Try it in 5 minutes →
  Use cases → Capabilities → Evidence → How it works → Integration →
  Limitations → Roadmap → Contributing. Lead with engineering outcomes and
  graduated adoption (on-demand use, project-aware, verified engineering,
  agentic integration) rather than internal mechanism inventory; keep
  "Knowledge into capability. Capability into evidence." as a secondary
  identity. Explain the neuro-symbolic combination after the value/outcome
  sections, distinguish delivered/verified capabilities from proposed/planned
  ones and preserve limitations/refusals. Keep the existing historical
  migration note/record accurate; update current-status statements to the
  delivered V2 slices.
- **F1 — documentation truth and drift fixes (`README.md`, `docs/README.md`,
  `docs/integrations/opencode.md`).** Reconcile concrete drift discovered by
  the review against the current repository: `python-luminary` README wording
  versus the 7 cases/partial evidence in `docs/evals/coverage.md`; installation
  instructions that currently require manual global symlinks versus contextual
  activation still planned under #68/#69/#89; package identity
  (`agent-skills`, private, `1.0.0`) documented as the deliberate ADR-0001
  compatibility decision rather than an unexplained mismatch; stale
  historical CLI claims reconciled with `docs/cli.md` CLI0–CLI3. Fix docs
  maps/links and preserve historical specs, evidence records, run artifacts,
  changelog and issue history unchanged.
- **F2 — initial capability value sheets (`docs/capabilities.md`).** Add one
  static, versioned-by-doc-value-table page for the core engineering
  capabilities (at least Engineering Discovery, Intent Preservation/verified
  specification and implementation, Continuous Engineering Assurance/verified
  review and architecture/code/doc checks, Engineering Expertise/luminaries,
  and Bootstrap/CLI/evaluation mechanisms as supporting capabilities). Each
  sheet names: problem solved, when to use, what the agent/neural component
  judges, symbolic contracts/decisions/constraints, deterministic
  verification/receipts, observable result, limitations/unknowns and links to
  existing evidence/specs. Ground every claim in existing specs/evals; make no
  new benchmark/superiority claim and do not create a metadata schema/generator
  yet.
- **F3 — verification and bookkeeping.** Verify links, current-status claims
  and concrete drift fixes by inspection/grep/diff against `coverage.md`,
  `docs/roadmap.md`, `docs/cli.md` and ADR-0001; run the model-free gates.
  Record doc-only verification in the spec Results and note issue #44 metadata
  drift/bookkeeping separately if addressed outside files. Do not modify the
  `docs/roadmap.md` policy or any historical evidence.

## Non-Goals

- New capability/CLI/skill code, metadata schema/generator, package rename/
  version/publish, registry/install tooling, contextual activation
  implementation (#68/#69/#89), policy/pipeline/README-as-policy change,
  rewriting historical specs/evals/changelog or running paid evaluations.
- Changing `docs/evals/coverage.md` measured results, claim superiority/
  aggregate performance, or invent product direction beyond existing issues/
  ADRs/specs and the accepted review decisions. Voice/UI-state work is not
  applicable (no product UI or voice doc in this repo).

## Acceptance Criteria

1. `README.md` follows the consumer-oriented sections (Why/Try it in 5 minutes/
   Use cases/Capabilities/Evidence/How it works/Integration/Limitations/
   Roadmap/Contributing), communicates value and graduated adoption before
   internal mechanisms, states delivered vs planned V2 capabilities/limitations
   truthfully and retains the secondary identity phrase.
2. Concrete documentation drift is corrected and traceable in `README.md`,
   `docs/README.md` and `docs/integrations/opencode.md`: `python-luminary`
   coverage/evidence wording, installation vs contextual activation status,
   ADR-0001 package identity explanation and stale CLI claims matching
   `docs/cli.md`; historical evidence/specs/run records remain untouched.
3. `docs/capabilities.md` contains static value sheets for the core
   capabilities with problem, when-to-use, neural judgment, symbolic
   constraints, deterministic verification, result, limitations and evidence/
   spec links; every claim is grounded in existing repository evidence and no
   metadata engine/schema is added.
4. All changed claims/links are verified against current repository files and
   listed model-free gates pass with only declared files changed; no code,
   runtime, policy, historical evidence, paid draw or release tag change.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** make README outcome-oriented/current-status truthful,
  fix concrete coverage/install/package-identity/CLI documentation drift and
  add grounded static capability value sheets; **MUST NOT** add code/schema/
  metadata engine, change policy/package identity/measurements or rewrite
  historical records, and never claim unmeasured superiority. **SHOULD** keep
  the secondary identity phrase and link to existing evidence/specs.
- Entities: consumer-oriented README sections; graduated adoption; delivered
  V2 capabilities/limitations; Python Luminary 7 cases/partial evidence;
  contextual activation status; ADR-0001 private package identity; CLI0–CLI3;
  static capability value sheet fields/evidence links.
- Approach: inventory current README/docs/evidence drift against files; rewrite
  README narrative and fix drift/docs map; author static capability sheets
  from existing specs/evals; verify links/claims and run gates.
- Structure: `README.md`, `docs/README.md`, `docs/capabilities.md`,
  `docs/integrations/opencode.md`, this spec.
- Operations: collect current claims and evidence sources; rewrite README
  sections; fix drift/links/map; write capability sheets; verify with grep/
  link/claim checks and gates; update spec Results.
- Norms: English docs, exact repo paths/links, plain consumer language, no
  aggregate score/speedup claims, Conventional Commits, preserve history and
  evidence; no UI/voice ceremony for this repository.
- Safeguards: **MUST NOT** edit runtime/code/scripts/skills/evals/gates/policy,
  `docs/evals/coverage.md` measurements, package name/version, or historical
  specs/evidence; no paid/model/network action, new engine or unmeasured claim.
- Tests: spec-check on this spec, validate-skills, eval check, sensor parity,
  plus inspection/grep/link/claim checks recorded in Results.

## Results

Implemented 2026-12-17 in the batch worktree for SPEC-0153 + SPEC-0154, docs-only
and without code/runtime/policy/historical-evidence change, paid draw or tag.

- `README.md` rewritten around the consumer path: Why Peritia? → Try it in 5
  minutes → Use cases → Capabilities → Evidence → How it works → Integration →
  Limitations → Roadmap → Contributing, with the secondary identity phrase
  kept, graduated adoption/outcome framing first, neuro-symbolic composition
  explained after the value sections, and delivered vs planned capabilities
  stated truthfully (CLI0–CLI3 read-only/evaluation delivered, authority/apply
  and profiles deferred; drafts and limits named). It retains the `Assertions`
  heading expected by `CONTRIBUTING.md` and documents the local CLI contract,
  evidence levels, companion skills, package identity and limits.
- Concrete drift fixed: `python-luminary` now reports 7 authored cases with
  partial evidence (including the #10 separator and #9 regression) instead of
  the stale unmeasured wording; installation is described as the current manual
  global symlink route with contextual activation/profiles explicitly planned
  under #68/#69/#89 and not implemented; package identity
  (`agent-skills`/`1.0.0`/`private: true`) is explained as the deliberate
  ADR-0001 compatibility state with no published package; stale "V2 not
  implemented/new CLI proposed" text is replaced with the delivered CLI0–CLI3
  surface and deferred authority/apply (#88) and profiles (#89), consistent
  with `docs/cli.md`. `docs/README.md` and `docs/integrations/opencode.md`
  carry the matching truth fixes (repo architecture vs product docs, manual
  install vs contextual activation, repo-local `.opencode/opencode.json`).
- `docs/capabilities.md` adds static, grounded value sheets for Engineering
  Discovery, Intent Preservation (verified specification and implementation),
  Continuous Engineering Assurance (verified review and audits), Engineering
  Expertise (Luminaries), and Bootstrap/harness plus Local CLI/evaluation as
  supporting capabilities, each with problem, when to use, neural judgment,
  symbolic constraints, deterministic verification, result, limitations and
  links to existing specs/ADRs/evidence. No metadata schema/generator or new
  benchmark/superiority claim was added.
- Verification: all relative links in the changed docs resolve; claims checked
  by inspection/grep against `docs/evals/coverage.md`, `docs/cli.md`,
  `docs/roadmap.md`, `docs/milestones/README.md` and ADR-0001; model-free gates
  pass (spec-check on this spec, validate-skills 18 clear, eval check 135 cases/
  133 runnable/2 manual/133 fixtures, 575 eval-lib, 319 lib, 90 bootstrap,
  sensor parity 2/2, evidence audit 6 docs/0 errors/0 warnings). Only the
  declared files changed; historical specs/evals/run records, measured results
  and policy remain untouched. Issue #44 metadata drift (title says M6/P0 while
  body says M5/P1) is noted for tracker bookkeeping outside this docs slice and
  was not edited here.
