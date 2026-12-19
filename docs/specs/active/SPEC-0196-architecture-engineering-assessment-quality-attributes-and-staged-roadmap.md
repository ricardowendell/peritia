---
id: SPEC-0196
title: Architecture engineering assessment, quality attributes, readiness matrix and staged roadmap
status: ready
priority: high
milestone: V2.28.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-222
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-222 - architecture-engineering-assessment-quality-attributes-readiness-matrix-and-staged-roadmap.md
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/106
  - https://github.com/ricardowendell/peritia/issues/108
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/102
  - https://github.com/ricardowendell/peritia/issues/114
  - https://github.com/ricardowendell/peritia/issues/116
  - docs/analysis/architecture/typescript-migration-rules.md
  - docs/analysis/architecture/activation-characterization.md
  - docs/analysis/architecture/cli-contract-inventory.md
  - docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0009-explicit-review-enforcement-and-provenance.md
  - docs/decisions/ADR-0010-project-local-evidence-store.md
  - docs/architecture.md
  - docs/analysis/architecture/schema-typing-inventory.md
  - docs/analysis/architecture/schema-tooling-spike.md
  - docs/evals/architecture-core.md
  - docs/evals/architecture-boundaries.md
  - docs/evals/architecture-tooling.md
  - docs/evals/architecture-kernel.md
  - docs/evals/architecture-assurance.md
  - docs/evals/architecture-assessment.md
  - docs/security/threat-model.md
  - docs/evals/quality-baselines.md
  - docs/evals/evidence-context.md
  - docs/evals/activation-characterization.md
  - docs/evals/cli-commander-pilot.md
  - docs/evals/readme-information-architecture.md
  - docs/strategy/v2/reconciliation.md
depends_on:
  - SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline
  - SPEC-0193-activation-domain-characterization-baseline
  - SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision
  - SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution
blocks: []
files:
  - docs/analysis/architecture/engineering-assessment.md
  - docs/analysis/architecture/quality-attributes-and-readiness.md
  - docs/evals/architecture-assessment.md
  - docs/architecture.md
  - docs/specs/active/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap.md
tests:
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap.md --base HEAD~1
---

# SPEC-0196: Architecture engineering assessment, quality attributes, readiness matrix and staged roadmap

> **V2.28.0 #112 P0 PROD4 read-only assessment slice; depends SPEC-0192–0195.**
> Produces the evidence-backed architecture assessment, quality-attribute
> scenarios, production-readiness matrix and staged roadmap at the
> post-foundation baseline. Read-only: no production refactor, dependency,
> schema/CLI/activation/contract change, D4/D8 diagram publication or policy
> change. Turns #112 into bounded implementation candidates with exact paths,
> protective tests, rollback and unknowns rather than another open-ended study.

## Purpose

With the foundation outputs merged (TypeScript migration rules/baseline,
activation characterization oracle, frozen CLI contract + Commander ADR/pilot/
archive distribution), the repository needs a single honest assessment of its
current architecture, where change is actually costly/risky, which quality
attributes are verified/partial/unknown, and what bounded slices should follow.
The issue requires distinguishing defects, risks, deliberate tradeoffs and
speculation; evidence-backed debt inventory; measurable quality-attribute
scenarios; a production-readiness matrix that does not self-certify from green
CI; and a staged roadmap with exact paths/contracts/protective tests/rollback/
dependencies. This slice records that assessment only; implementation slices
come later under their own specs/human horizon.

## User Outcome

A maintainer can read the engineering assessment and quality/readiness docs and
see the current subject commit, reproducible model-free facts (graph/module/
boundary/test/verification-cost/change-coupling evidence), explicit debt/risk/
tradeoff/speculation classification, owner/priority/next action for each item,
quality-attribute scenarios with measures and evidence gaps, a truthful
production-readiness matrix (verified/partial/unknown, no checkbox theater), and
a staged roadmap naming exact future slice paths/contracts/oracles/rollback/
dependencies (activation decomposition, remaining CLI migration, evidence-domain
consolidation, property/mutation tests, D4/D8 diagrams, CI/security/release
remainders). `docs/architecture.md` links the assessment without changing
normative rules. No production code, tests, dependencies, diagrams or policy
change; no D4/D8 publication (deferred to #114 per the approved plan).

## Scope

- **F0 — read-only engineering assessment
  (`docs/analysis/architecture/engineering-assessment.md`).**
  - Fix an explicit reproducible subject baseline (activation commit/hash, date,
    host/Node/tools; record if HEAD moves during work and use a frozen commit
    for all file/line/graph measurements). Provide exact model-free commands
    used (git ls-files/log/numstat, dependency-cruiser JSON/report or existing
    scanner, export/import/test inventories, `node --test` counts/cost, existing
    #116/protocol evidence references) with honest limits.
  - Actual architecture map:
    * module/dependency/import/cycle graph summary (typed `src/kernel/`,
      `src/capabilities/**`, new `src/cli/**`, legacy `scripts/**`, `bin/`,
      skills, eval lab; exact counts/dependency edges/cycles/exceptions after
      SPEC-0192/0194/0195; cite boundary gate rules/debt).
    * public surfaces/consumers: CLI commands/contract golden, evidence/
      contracts/schemas, review/receipt/implementation/spec/decision/evidence
      interfaces, activation write path/oracle, portable skills, archive/
      distribution; tests/seams/fixtures coverage; effect/authority boundaries
      (read-only vs writes, ADR-0009 assessment vs enforced gate, no trust
      uplift, project-local store, lock/fsync/revalidation).
    * change coupling/history hotspots and cohesion/complexity review with
      evidence (change frequency/paths, module responsibility overlap,
      duplication/candidate shared primitives, verification cost/suite counts/
      runtime, startup/archive metrics from existing evidence where available);
      size alone is not defect; clearly separate measured facts from hypothesis.
  - Explicit distinction: **defects** (with evidence/repro, impact/severity),
    **risks** (likelihood/impact/unknowns/owner), **deliberate tradeoffs**
    (with prior ADR/spec/evidence, cost accepted), **speculation/ideas**
    (unvalidated, not backlog promises); debt register items each with owner,
    current subject/evidence, priority/next action, rollback/verification cost.
    Include real remaining debt/exceptions (e.g. legacy `.mjs` boundaries, eval-
    lab import debt, activation monolith seams, evidence-domain overlap,
    docs/UX/CI/security/release gaps linked to issues) and do not pretend green
    CI/structural validity proves semantic quality/production readiness.
  - Reconcile/inventory architecture documents and contributor rules: actual
    `docs/architecture.md` rules, ADR-0007/0008/0009/0010, migration rules,
    CONTRIBUTING/AGENTS routing, glossary and reviewer expectations; note gaps/
    contradictions to fix in bounded follow-ups (do not rewrite policy here).
  - Staged roadmap with bounded future slices: exact paths/candidate modules,
    public contracts/invariants, protective tests/characterization/oracles,
    rollback, dependencies, non-goals and stop/refine criteria for at least:
    * #120 activation decomposition/adapters slices 2–4 (using characterization
      oracle, preserve safety/no behavior change),
    * #122 remaining command-family CLI migration/TS launcher/docs (use golden
      contract/Commander pilot/archive proof),
    * #121 evidence/verification/assurance domain consolidation (exact typed
      vertical slices, preserve EV1/EV2 and authority),
    * #123 property-based/targeted mutation testing for critical invariants,
    * #114 D4/D8/D6–D11 diagram portfolio with #110 noise/authority mapping,
    * remaining #110/#111/#71/#70 CI/security/release follow-ups (human-gated
      admin/publish items explicit), and #102 outcome evaluation remain separate
      budget-gated.
    Explicit logical order/dependencies and what is NOT approved; no new horizon
    activation/policy/agent/merge authority.

- **F1 — quality-attribute scenarios and production-readiness matrix
  (`docs/analysis/architecture/quality-attributes-and-readiness.md`).**
  - Quality-attribute scenarios for reliability, portability, compatibility,
    maintainability, security and latency: each scenario has stimulus/environment/
    response/measure, verification method/oracle, current evidence/result and
    status (`verified`/`partial`/`unknown`/`unsupported`), owner and gap/action.
    Use measurements/evidence from current repo (tests, #116 baselines,
    characterization, CLI pilot, archive smoke, threat model) and explicitly
    mark unmeasured/host-specific/external claims unknown; no production
    certification/superiority/extrapolation.
  - Compact production-readiness matrix linking activation, CI/quality gates,
    security/supply chain, docs/diagrams, contributor/onboarding, release/
    distribution, performance/measurement and #102 external outcomes; status
    verified/partial/unknown with current subject/evidence/next action; state
    that no item is self-certified by a checkbox and production readiness is
    not declared. Link exact evidence paths/issues; separate model-free proof
    from behavioral/outcome evidence and human/admin gates (e.g. live release/
    admin protection, external consumer/trial).
  - Recommended staged order/decision gates for next horizon(s), with owner/
    dependencies and stop/rollback criteria; identify immediate highest-value
    bounded slices but do not implement/activate them.

- **F2 — evidence, architecture link and verification
  (`docs/evals/architecture-assessment.md`, `docs/architecture.md`).**
  - Evidence page records exact model-free commands/results/limits/subject
    commit/host/tools and evidence links; state explicitly no source code/
    dependency/schema/CLI/activation/contract/policy/diagram-publication change,
    no external outcome/paid/model/network/research claim, no production
    certification; list unverified categories (external human/consumer outcomes
    #102, live release/admin, Linux/Windows if unobserved, semantic SOLID review
    limits).
  - Update only `docs/architecture.md` Related records/status link to the
    assessment (and if tiny factual consistency fixes to existing links are
    required by docs-assurance, keep them minimal, no normative rule/policy
    change); preserve historical specs/runs/evals.
  - Run declared gates; update spec Results/status implemented exact counts/
    changed files.

## Non-Goals

- No production code/refactor/migration/extraction/architecture changes (no
  `src/**`, `scripts/**`, `bin/**`, skills, contracts/schemas, tests, package/
  lockfile/config/CI changes); no new dependencies/tools/runner/framework/
  dashboard/global metric store.
- No D4/D8 diagram publication or D6–D11 portfolio work (deferred to #114
  follow-up per approved plan; no diagram registry edits here), no broad DDD
  rewrite/folder mandate/class hierarchy/generic kernel.
- No new policy/agent/approval/merge authority, no horizon activation, no tag/
  push/paid/model/network/research draw, no proprietary/external participant
  outcome claim, no production readiness/certification/behavioral superiority
  claim.
- No historical rewrite or fabricated metrics/measurements; no changes to
  existing ADRs/specs/runs/evals/quality baselines; no rewriting green CI as
  proof of semantic quality; no `docs/README.md` edit (activation/closure
  bookkeeping); no files outside declared set; no global/real project mutation.

## Acceptance Criteria

1. `docs/analysis/architecture/engineering-assessment.md` fixes a reproducible
   subject baseline and records actual dependency/import/cycle graph and
   exceptions, public surfaces/consumers, test seams/coverage, effect/authority
   boundaries, cohesion/complexity/change-coupling/verification cost, and
   explicit defects/risks/deliberate tradeoffs/speculation classification with
   evidence links and honest limits; no hypothesis presented as fact.
2. The assessment includes an evidence-backed debt/risk register (owner/current
   subject/evidence/priority/next action) and a staged architecture roadmap with
   exact candidate paths/contracts/protective tests/characterization oracles/
   rollback/dependencies/non-goals/stop-refine criteria for #120, #122, #121,
   #123, #114 and linked CI/security/release/#102 follow-ups, with explicit
   separation from approved policy/work and no new authority.
3. `docs/analysis/architecture/quality-attributes-and-readiness.md` provides
   measurable scenarios for reliability/portability/compatibility/maintainability/
   security/latency (stimulus/environment/response/measure/evidence/status/
   owner/gap) and a compact production-readiness matrix linking activation/CI/
   security/docs/diagrams/contributor/release/performance/#102 with truthful
   verified/partial/unknown status, subject/evidence/next action and explicit
   statement that production readiness is not declared/no self-certified
   checkboxes.
4. `docs/evals/architecture-assessment.md` records exact model-free commands/
   results/limits/subject/host/tools and evidence links, confirms read-only no
   source/dependency/schema/CLI/activation/contract/policy/diagram changes and
   honest unverified/external/paid/admin limits; `docs/architecture.md` only
   adds related-record/status link without normative drift; docs-assurance/
   transparency/catalog/evidence/skills/eval and declared gates green.
5. Only the 5 declared files change; `node scripts/check-docs-assurance.mjs`,
   `node scripts/check-capability-transparency.mjs`, `node
   scripts/check-catalog.mjs`, `node scripts/check-evidence.mjs`, `node --test
   scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`,
   `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs
   check --root skills` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST create
  `docs/analysis/architecture/engineering-assessment.md` at an explicit
  reproducible subject baseline (commit hash/date/host/Node/tools + actual
  model-free commands/limits) containing: actual module/dependency/import/cycle
  graph with counts/rules/debt exceptions after SPEC-0192/0194/0195; public
  surfaces/consumers (CLI golden contract, evidence/review/decision/
  implementation/spec/evidence interfaces/contracts, activation write/oracle
  path, portable skills, archive/distribution, tests/seams/effect-authority
  boundaries); cohesion/complexity/duplication/change-coupling/change history/
  verification cost and existing measured startup/archive/suite evidence;
  explicit separation of measured defects (impact/evidence), risks (likelihood/
  unknown/owner), deliberate tradeoffs (prior decision/evidence/cost), and
  speculation; evidence-backed debt/risk register with owner/current subject/
  evidence/priority/next action; reconciliation/gap inventory of architecture/
  ADR-0007/0008/0009/0010/migration rules/CONTRIBUTING/AGENTS/glossary/reviewer
  expectations without rewriting policy; and a staged roadmap with bounded
  future slices naming exact candidate paths/public contracts/invariants/
  protective tests/characterization oracles/rollback/dependencies/non-goals/stop-
  refine criteria for #120 activation decomposition slices 2-4 using
  characterization, #122 remaining CLI family migration using golden/Commander
  pilot/archive proof, #121 evidence/verification/assurance consolidation,
  #123 property/mutation #114 D4/D8/D6-D11 diagrams #110/#111/#71/#70 CI/
  security/release/admin human-gated items and #102 budget-gated external
  outcomes, with logical order/not-approved boundaries/no new authority. It MUST
  create `docs/analysis/architecture/quality-attributes-and-readiness.md` with
  measurable scenarios for reliability/portability/compatibility/maintainability/
  security/latency (stimulus/environment/response/measure/verification method/
  evidence/current result/status verified-partial-unknown-unsupported/owner/
  gap-action) grounded in current repo evidence and honest unknown/host-specific
  limits, plus a compact production-readiness matrix linking activation/CI/
  security/docs/diagrams/contributor/release/performance/#102 with truthful
  status/subject/evidence/next action and explicit non-self-certification/
  production readiness not declared/no green-CI proof claims. It MUST create
  `docs/evals/architecture-assessment.md` recording exact model-free commands/
  results/limits/subject/host/tools/evidence links, read-only scope/no source/
  dependency/schema/CLI/activation/contract/policy/diagram change, unverified
  external/paid/model/human/admin/Linux-Windows/#102 limits. It MUST update
  `docs/architecture.md` only with related-record/status link to the assessment
  (minimal factual link consistency if needed, no normative rule/policy change).
  It MUST NOT modify production source/scripts/bin/skills/contracts/schemas/
  tests/package/lockfile/config/CI/policy/agents, add dependencies/tools/runner/
  framework/dashboard/global store, publish D4/D8/D6-D11 diagrams/registry edits,
  refactor/migrate code, invent metrics/results/defects/certification/superiority,
  rewrite historical specs/ADRs/runs/evals/quality baselines, edit docs/README.md,
  mutate global/real state/leave temp fixtures, or make paid/model/network/
  research draw/tag. It SHOULD ground every claim in inspected files/commands,
  cite file:line/evidence where practical, distinguish verified/partial/unknown,
  keep roadmap bounded/actionable with exact paths/tests/rollback, update spec
  Results/status implemented exact counts/files, run declared gates/spec-check,
  and commit locally Conventional Commit without push.
- Entities: reproducible baseline subject commit/host/Node/tools/commands/limits;
  actual dependency/import/cycle graph/rules/debt after foundation; public
  surfaces/consumers CLI golden/contracts/evidence-review-decision-implementation-
  spec/activation oracle/portable skills/archive/test seams/effect-authority
  boundaries; cohesion/complexity/duplication/change coupling/history/verif
  cost/measured startup-archive-suite evidence; defects/risks/tradeoffs/
  speculation; debt/risk register owner/evidence/priority/next action; doc/ADR/
  rule/routing reconciliation; staged roadmap bounded slices #120 #122 #121
  #123 #114 #110/#111/#71/#70/#102 exact paths/contracts/oracles/protective
  tests/rollback/dependencies/non-goals/stop-refine/no approval; quality-
  attribute scenarios reliability/portability/compatibility/maintainability/
  security/latency with stimulus/environment/response/measure/oracle/evidence/
  status/owner/gap; production-readiness matrix activation/CI/security/docs/
  diagrams/contributor/release/performance/#102 status/evidence/next action/no
  self-certification/no production declared; evidence exact commands/results/
  limits/subject/read-only/unverified external-human-admin-Linux-Windows-#102
  limits; architecture related link no normative drift; only 5 files; no code/
  tests/deps/schema/CLI/activation/contract/config/CI/policy/diagrams/history
  rewrite/docs README edit/global mutation/paid draw/tag.
- Approach: Read merged foundation outputs/specs/ADRs/code/config/evidence; fix
  reproducible baseline and collect model-free measurements/commands; synthesize
  graph/surfaces/risks/debt/tradeoffs/roadmap; write quality scenarios/readiness
  matrix; link evidence and update architecture related records minimally;
  validate docs/gates/spec-check; record limits/update spec Results/status
  implemented; commit locally.
- Structure: `docs/analysis/architecture/engineering-assessment.md`,
  `docs/analysis/architecture/quality-attributes-and-readiness.md`,
  `docs/evals/architecture-assessment.md`, `docs/architecture.md`, this spec.
  No changes to other docs/code/config/diagrams/registry/history.
- Operations: Step 1 inspect merged foundation evidence/rules/contracts/current
  repo and run reproducible model-free baseline commands (graph and file/test/
  cost/change measurements) recording subject/host/tools/limits. Step 2 write
  engineering assessment/classification/debt register/staged roadmap. Step 3
  write quality-attribute scenarios and production-readiness matrix with truthful
  statuses/evidence/gaps; update architecture related-record/status link only.
  Step 4 write evidence exact commands/results/limits; update spec Results/status
  implemented; run all declared gates/spec-check `--base HEAD~1`; confirm only 5
  declared files changed; commit locally Conventional Commit; no push/tag.
- Norms: Evidence over opinion; distinguish measured facts/risks/tradeoffs/
  speculation; honest verified/partial/unknown/unsupported statuses; no
  production certification/green-CI overclaim; preserve historical/ADR/policy
  authority; read-only; bounded actionable roadmap; Conventional Commit locally,
  no push.
- Safeguards: Never edit production code/tests/config/deps/schemas/contracts/
  CLI/activation/policy/CI/agents/diagrams/registry/history/docs README;
  never fabricate measurements/checks/outcomes/readiness/certification or turn
  unknown into verified/pass; never add tools/runner/dashboard/store/framework;
  never implement future slices/#120/#122/#121/#123/#114 without approved specs;
  never introduce new authority/agent/process layer; never mutate global/real
  repo/leave temp files; never edit files outside 5 declared; no paid/model/
  network/research draw/tag.
- Tests: reproducible read-only model-free commands documented/rerun (graph/
  counts/grep/git history/test/timing evidence where feasible); docs-assurance/
  transparency/catalog/evidence/validate-skills/eval check; full lib tests, tsc,
  boundaries; spec-check; honest observed-vs-unverified evidence and no
  source/config/diagram/policy changes.

## Results

Implementation evidence will be recorded here after the bounded V2.28.0
implementation and review.
