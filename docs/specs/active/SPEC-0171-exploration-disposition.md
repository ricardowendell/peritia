---
id: SPEC-0171
title: Exploration artifact disposition and explicit promotion protocol
status: implemented
priority: high
milestone: V2.18.0
capabilities:
  - pipeline
  - evals
task: TASK-194
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-194 - exploration-define-artifact-disposition-and-explicit-promotion-protocol.md
  - https://github.com/ricardowendell/peritia/issues/94
  - https://github.com/ricardowendell/peritia/issues/92
  - https://github.com/ricardowendell/peritia/issues/39
  - https://github.com/ricardowendell/peritia/issues/52
  - docs/analysis/gates/gate-evolution.md
  - docs/evals/evaluation-protocol.md
  - docs/product/service-blueprint.md
  - docs/glossary.md
  - docs/specs/active/SPEC-0169-exploratory-routing.md
depends_on:
  - SPEC-0169-exploratory-routing
blocks: []
files:
  - docs/analysis/exploration/disposition.md
  - docs/evals/exploration-disposition.md
  - docs/specs/active/SPEC-0171-exploration-disposition.md
tests:
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0171-exploration-disposition.md
---

# SPEC-0171: Exploration artifact disposition and explicit promotion protocol

> **V2.18 exploratory-engineering slice (#94, EXP3; depends on SPEC-0169/#92;
> reuses #39 receipts and #52 gate lifecycle/risk controls).** Protocol and
> model-free fixtures/evidence only: defines discard/iterate/retain-evidence/
> promote without automatic conversion of disposable artifacts into durable
> assets, and without a new skill, engine or duplicate lifecycle store.

## Purpose

Exploratory work produces code, fixtures, contracts, temporary resources and
learning that must not silently become production assets. #94 needs an explicit
disposition model that preserves rejected findings, separates reusable
knowledge/fixtures/contracts/code/temporary resources, inventories promotion
gaps proportionately and requires independent authorization/durable readiness.
This slice captures that protocol and demonstrates its decisions/rejections
model-free, reusing existing receipts, gate lifecycle and spec workflow.

## User Outcome

A maintainer can record an **Exploration disposition** for exploratory artifacts
— discard, iterate, retain evidence or promote — with scope, owner, rationale/
provenance and applicable authority. They can discard a prototype while keeping
its findings, iterate with recorded evidence, retain evidence only, or promote
through an explicit approval and minimal promotion plan that links the original
evidence to an existing spec/durable workflow. Unauthorized promotion, stale
artifacts, omitted obligations, unresolved critical risks and destructive
cleanup are rejected; durable gates still apply and no prototype becomes
production merely by existing.

## Scope

- **F0 — disposition/promotion protocol
  (`docs/analysis/exploration/disposition.md`).**
  - Reuse accepted glossary **Exploratory activity** and **Exploration
    disposition**; define the four choices (discard, iterate, retain evidence,
    promote) with required scope, owner, rationale, provenance and authority.
  - Reuse #39 `ImplementationReceipt`/implementation contracts and #52 gate
    lifecycle/risk-based controls; do not create a competing lifecycle store or
    mandatory production checklist before exploration. Separate reusable
    knowledge, fixtures, contracts, code and temporary resources; inventory
    debt, dependencies, licenses, security, missing tests, assumptions and
    operational gaps proportionately to the promotion scope.
  - Promotion requires explicit human authorization and durable readiness
    assessment; it may rewrite rather than adopt prototype code; durable gates
    still apply (no implicit merge or production access). Preserve rejected
    findings and evidence-only retention; cleanup only approved paths/resources
    with explicit destructive-cleanup rejection when approval is missing or
    stale. Produce an actionable minimal promotion plan linked to original
    evidence and the existing spec workflow (no duplicate lifecycle store).
  - Define negative/rejection rules for unauthorized promotion, stale artifacts/
    evidence, omitted obligations, unresolved critical risks and destructive
    cleanup; distinguish readiness to explore from readiness to ship.
- **F1 — model-free fixtures/evidence
  (`docs/evals/exploration-disposition.md`).**
  Record deterministic fixtures/cases and walkthrough results for:
  disposable prototype discard with retained findings; iteration with evidence;
  evidence-only retention; explicitly approved durable slice with minimal
  promotion plan linked to evidence/spec workflow; rejection cases for
  unauthorized promotion/stale artifacts/omitted obligations/unresolved
  critical risks/destructive cleanup; proof durable gates still apply and no
  production mutation occurs. Record exact inputs/commands/results where
  applicable, negative/inconclusive/unknown limits and no paid/model run.

## Non-Goals

- New skill, executable code/validator/engine, duplicate lifecycle store,
  mandatory production checklist before exploration, automatic promotion or
  cleanup permission, implicit merge/production access.
- Changing receipts/gate lifecycle/spec contract machinery, policy/CI/config,
  existing skills or historical evidence; paid/model/network draw, installer,
  runtime dependency or tag.
- Live pilot/consumer evaluation (#95 deferred); rewriting #39/#52 contracts or
  adding a promotion engine.

## Acceptance Criteria

1. `docs/analysis/exploration/disposition.md` defines discard/iterate/retain-
   evidence/promote with scope/owner/rationale/provenance/authority, reuse of
   #39 receipts and #52 gate lifecycle/risk controls, proportional debt/
   dependency/license/security/test/assumption/operational inventory, explicit
   promotion authorization and durable readiness/rewrite path, rejected-finding
   preservation, approved-path-only cleanup, minimal promotion plan linked to
   evidence/spec workflow and no duplicate lifecycle store.
2. `docs/evals/exploration-disposition.md` records model-free fixtures/evidence
   for discard with retained findings, iteration, evidence-only retention and
   explicitly approved durable slice/minimal promotion plan; rejection cases for
   unauthorized promotion/stale artifacts/omitted obligations/unresolved
   critical risks/destructive cleanup and proof durable gates still apply;
   negative/inconclusive/unknown limits explicit.
3. No new skill/executable code/engine/runtime dependency/automatic promotion/
   merge or production access/paid draw/tag; only the three declared files
   change; evidence audit, lib tests and spec-check pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** define all four dispositions with scope/owner/
  rationale/provenance/authority; **MUST** reuse receipts/#52 controls and
  existing spec workflow, proportionally inventory promotion gaps, require
  explicit authorization/durable readiness and link a minimal promotion plan to
  original evidence; **MUST** demonstrate discard/iterate/evidence-retention/
  approved durable slice and rejection cases model-free. **MUST NOT** add a
  new skill/engine/lifecycle store, auto-promote/merge/write production,
  allow destructive cleanup without approval or run paid/model inference.
  **SHOULD** keep protocol concise and reuse existing glossary/evidence terms.
- Entities: Exploration disposition (discard/iterate/retain evidence/promote),
  scope/owner/rationale/provenance/authority, reusable knowledge/fixtures/
  contracts/code/temporary resources, debt/dependency/license/security/tests/
  assumptions/operational gaps, #39 ImplementationReceipt, #52 gate lifecycle/
  risk override, durable readiness, minimal promotion plan, rejected findings,
  approved-path cleanup, durable gates, readiness to explore vs ship.
- Approach: read glossary/service blueprint/evaluation protocol/#52 gate
  lifecycle/#39 receipt docs; write disposition protocol; construct model-free
  fixtures/walkthroughs for positive/negative cases; record exact evidence/
  limitations; run gates/spec-check.
- Structure: `docs/analysis/exploration/disposition.md`,
  `docs/evals/exploration-disposition.md`, this spec; no code/skill/runtime
  files.
- Operations: define disposition record/minimal promotion plan shape in prose;
  write fixture matrix covering decisions/rejections; verify durable gates/
  evidence links; record results/unknowns; update Results; run gates.
- Norms: concise accessible Markdown using existing glossary/evidence vocabulary;
  design principles Proportionality, Human authority, Honest degradation,
  Evidence over assertion, Intent continuity, Existing tools first, Portability
  and Empirical improvement respected; no fabricated metrics.
- Safeguards: **MUST NOT** add skill/code/engine/lifecycle store, modify
  policies/receipts/gates/skills/history, grant merge/production/cleanup
  authority or run model/network/paid draw; only declared files change.
- Tests: `node scripts/check-evidence.mjs`, `node --test scripts/lib/*.test.mjs`,
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0171-exploration-disposition.md --base HEAD~1`;
  inspect fixture decisions/rejections/durable gate proof/links.

## Results

Implemented as docs/evidence only with the exact three declared files:

- `docs/analysis/exploration/disposition.md` — exploration disposition and
  explicit promotion protocol: defines `discard`, `iterate`, `retain evidence`
  and `promote` with required scope/owner/rationale/provenance/authority;
  separates reusable knowledge/fixtures/contracts/code/temporary resources;
  reuses #39 implementation contracts/receipts, #52 gate lifecycle/risk controls
  and the existing spec workflow without a duplicate lifecycle store;
  proportionate promotion-gap inventory over debt/dependencies/licenses/
  security/missing tests/assumptions/operational gaps; explicit human promotion
  authorization, durable readiness and rewrite-vs-adopt path; rejected-finding
  preservation and evidence-only retention; approved-path-only cleanup with
  destructive-cleanup rejection for missing/stale approval; actionable minimal
  promotion plan linked to original evidence; negative/rejection rules and
  readiness-to-explore vs readiness-to-ship distinction.
- `docs/evals/exploration-disposition.md` — model-free paper fixtures and
  walkthrough outcomes: accepted discard-with-retained-findings, iteration,
  evidence-only retention and explicitly approved durable slice/minimal promotion
  plan; rejections for unauthorized promotion, stale artifacts/evidence, omitted
  obligations, unresolved critical risk and destructive cleanup (missing and
  stale/out-of-scope approval), plus supporting lost-finding/duplicate-store
  cases; durable-gates-still-apply and no-production-mutation proof; exact
  inputs/commands/results and honest limits/unknowns, no paid/model run or run
  dir.
- `docs/specs/active/SPEC-0171-exploration-disposition.md` — status implemented
  and this Results record.

Verification:

- `node scripts/check-evidence.mjs` — passed (`6 documents, 0 errors,
  0 warnings`; no run dirs/citations added).
- `node --test scripts/lib/*.test.mjs` — passed (`370 tests, 370 pass, 0 fail`).
- `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0171-exploration-disposition.md --base HEAD~1`
  — passed (`ok ... — contract holds`, exit 0) after the implementation commit,
  confirming `git diff --name-only HEAD~1...HEAD` touches exactly the three
  declared files.
- No new skill, executable code/engine/lifecycle store, runtime dependency,
  policy/receipt/gate/skill/history change, automatic promotion, merge,
  production access/write, paid draw or tag; only the three declared files
  change.
