---
id: SPEC-0167
title: Bounded architecture and documentation assurance slice
status: implemented
priority: high
milestone: V2.17.0
capabilities:
  - pipeline
  - evals
task: TASK-189
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-189 - assurance-deliver-bounded-architecture-and-documentation-assurance-slice.md
  - https://github.com/ricardowendell/peritia/issues/42
  - https://github.com/ricardowendell/peritia/issues/102
  - https://github.com/ricardowendell/peritia/issues/52
  - docs/architecture.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - .dependency-cruiser.mjs
  - docs/evals/architecture-boundaries.md
  - skills/audit-code-quality/SKILL.md
  - skills/audit-code-quality/references/architecture.md
  - skills/audit-code-quality/references/deterministic-checks.md
  - skills/audit-docs/SKILL.md
  - docs/product/value-and-evidence.md
  - docs/evals/evaluation-protocol.md
depends_on: []
blocks:
  - SPEC-0166-ambiguous-feature-journey
files:
  - skills/audit-code-quality/SKILL.md
  - skills/audit-code-quality/references/architecture.md
  - skills/audit-docs/SKILL.md
  - docs/analysis/assurance/protocol.md
  - docs/evals/architecture-assurance.md
  - docs/specs/active/SPEC-0167-architecture-assurance.md
tests:
  - node scripts/validate-skills.mjs --root skills
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0167-architecture-assurance.md
---

# SPEC-0167: Bounded architecture and documentation assurance slice

> **V2.17 verified-engineering slice (#42; coordinates #102 journey evidence and
> #52 gate lifecycle).** Evolves the existing `audit-code-quality` and
> `audit-docs` skills/practices and records a model-free assurance pilot using
> Peritia's existing dependency-cruiser boundary gate. Skills/docs/evidence
> only: no new engine/schema/scanner/runtime dependency, no policy promotion or
> paid draw.

## Purpose

#42 asks for architecture and documentation assurance with domain-specific
facts: `ArchitectureFacts`, `DebtRegister`, `DocumentationClaimSet` and
`DriftReport`, separating deterministic facts from deep-module judgment and
future intent from drift, applying fitness functions only to accepted
constraints. Full EKC #53/#54 is deferred. This bounded slice makes the
existing audit skills explicit about those boundaries and proves the pilot with
one accepted Peritia invariant (`kernel-inward-only` from ADR-0008 /
`docs/architecture.md` / `.dependency-cruiser.mjs`) plus documentation drift
cases, using existing tools and recorded evidence rather than a new engine.

## User Outcome

A developer or reviewer can invoke the existing audit skills and see read-only
ArchitectureFacts/DebtRegister or DocumentationClaimSet/DriftReport outputs that
cite the accepted constraint, its provenance/scope and the existing tool rule;
a violating change yields the exact forbidden edge/rule and corrective recheck,
an irrelevant change does not trigger a finding, and stale claims are
distinguished from intentional evolution and future intent. Missing, stale or
erroring checks stay `unknown`; no overall score exists. Evidence records
healthy/violating/irrelevant probes, stale-claim/future-intent cases, latency
and comparison against a review-only baseline.

## Scope

- **F0 — audit skill contracts (`skills/audit-code-quality/SKILL.md`,
  `skills/audit-code-quality/references/architecture.md`,
  `skills/audit-docs/SKILL.md`).**
  - In `audit-code-quality`, make the read-only **ArchitectureFacts** and
    **DebtRegister** boundary explicit: accepted constraints carry provenance
    (architecture doc/ADR), scope and existing tool binding (for example the
    dependency-cruiser rule and `.dependency-cruiser.mjs`); deterministic
    facts/edges/cycles stay separate from deep-module `judgement`; a violating
    change reports the exact edge/rule and smallest corrective recheck; missing
    tool, stale baseline or erroring check is `unknown`, never clean; no
    overall score. Preserve existing dimensions, authority order, cap/refusal/
    read-only guardrails and avoid duplicating `review-code`/`tighten-harness`.
  - In `audit-docs` drift mode, make **DocumentationClaimSet** and
    **DriftReport** boundaries explicit: enumerate falsifiable claims, cite both
    doc/code (`file:line`) and tool/test evidence where applicable; classify
    stale claim vs intentional evolution vs future intent, filter draft/ready/
    backlog/proposed future text so it is not a false-positive drift finding;
    read-only proposals only, no scanner/dependency/engine.
- **F1 — frozen assurance pilot protocol
  (`docs/analysis/assurance/protocol.md`).** Define before executing:
  - accepted invariant **`kernel-inward-only`** from
    `docs/decisions/ADR-0008-narrow-pure-kernel.md`,
    `docs/architecture.md` and `.dependency-cruiser.mjs`; record provenance,
    scope (production modules including `src/kernel/**`), existing tool binding
    (`npm run boundaries` / dependency-cruiser) and failure mode;
  - cases: **healthy** baseline, **violating** change (forbidden kernel outward
    dependency/edge), **irrelevant** change (docs/unrelated edit that must not
    trigger), **stale claim** documentation case and **false-positive future
    doc** (draft/planned text that must not be classified as drift);
  - read-only procedure, exact commands/timings, missing/stale/error/unknown
    rules, review-only baseline comparison (evidence available only at review vs
    affected-diff check during edit), metrics (detection timing/latency, false
    positives, evidence completeness/rework, cost), no aggregate score and no
    implicit policy promotion; no paid/model evaluator or live session required
    for this model-free protocol.
- **F2 — evidence (`docs/evals/architecture-assurance.md`).** Execute the
  protocol with temporary probes/cases (restore/cleanup proven; no committed
  temp files), record exact commands/results, invariant binding, healthy/
  violating/irrelevant/stale-claim/future-doc outcomes, corrective recheck,
  timing/latency and honest comparison to review-only baseline, false
  positives/evidence completeness/rework/cost limitations, and what remains
  unmeasured. Show proof the accepted invariant (not a proxy metric) is
  exercised. Preserve historical architecture evidence untouched.

## Non-Goals

- New analyzer/scanner/engine, generic schema/framework, rules engine, universal
  line-count/assertion/coverage requirement, automatic policy promotion or
  gate lifecycle mutation (#52 owns gate evolution).
- Changing `.dependency-cruiser.mjs`, policy/CI/hooks, source code, skills
  other than the declared audit skill docs, runner/eval corpus or historical
  evidence; no NSDH/PDLC dependency, installer, runtime dependency or paid draw.
- Full EKC #53/#54 discovery/authority, broad audit redesign or fixing debt
  edges beyond the bounded probes.

## Acceptance Criteria

1. `audit-code-quality` and `audit-docs` skill docs clearly separate read-only
   ArchitectureFacts/DebtRegister and DocumentationClaimSet/DriftReport
   boundaries with accepted-constraint provenance/scope/tool binding, exact
   actionable edge/rule or stale-claim findings, future-intent filtering,
   missing/stale/error unknown handling, facts vs judgment separation and no
   overall score.
2. `docs/analysis/assurance/protocol.md` and
   `docs/evals/architecture-assurance.md` record the frozen pilot protocol and
   executed evidence for healthy, violating, irrelevant, stale-claim and
   false-positive future-doc cases using the existing dependency-cruiser gate
   and audit tools, with detection timing/latency, false positives, evidence
   completeness/rework comparison vs review-only baseline, corrective recheck
   and honest limitations.
3. No new engine/schema/scanner/runtime dependency, automatic policy promotion,
   policy/CI/config/.dependency-cruiser change, paid/model evaluator or release
   tag is created; only declared files change; validate-skills, evidence audit,
   lib tests and spec-check pass.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** make existing audit skill contracts explicit for
  ArchitectureFacts/DebtRegister and DocumentationClaimSet/DriftReport;
  **MUST** freeze and execute the model-free pilot using accepted
  `kernel-inward-only` provenance/scope/tool binding and healthy/violating/
  irrelevant/stale-claim/future-doc cases; **MUST** record exact commands,
  timing/latency, false positives, evidence completeness/rework vs review-only
  and unknown/missing/stale/error handling; **MUST NOT** add an engine/schema/
  scanner/runtime dependency, change policy/CI/`.dependency-cruiser.mjs`, or
  promote policy automatically. **SHOULD** keep skill changes concise and reuse
  existing audit output shapes.
- Entities: ArchitectureFacts, DebtRegister, DocumentationClaimSet, DriftReport,
  accepted constraint `kernel-inward-only`, provenance (ADR-0008/
  docs/architecture.md), existing tool binding `.dependency-cruiser.mjs`/
  `npm run boundaries`, healthy/violating/irrelevant changes, stale claim vs
  intentional evolution vs future intent, false-positive future doc, missing/
  stale/error unknown, review-only baseline, detection latency/false positives/
  rework/cost, no overall score.
- Approach: read existing audit skills/references/architecture/ADR/boundary
  evidence; update skills concisely; freeze protocol; create temp probes and
  run boundary gate/re-checks and docs-drift cases; record evidence/limitations;
  run gates and spec-check.
- Structure: `skills/audit-code-quality/SKILL.md`,
  `skills/audit-code-quality/references/architecture.md`,
  `skills/audit-docs/SKILL.md`, `docs/analysis/assurance/protocol.md`,
  `docs/evals/architecture-assurance.md` and this spec; no code/config changes.
- Operations: preserve skill constraints; describe facts/judgment/tool binding
  and drift classification; run baseline boundary gate and timings; create
  temporary violating/irrelevant probes (remove/restore, prove baseline green);
  exercise stale/future docs cases; record results/limitations; update Results.
- Norms: concise English Markdown; existing glossary/evidence vocabulary; design
  principles Evidence over assertion, Honest degradation, Existing tools first,
  Human authority, Proportionality, Empirical improvement respected; no new
  names beyond the issue terms unless defined once; no fabricated metrics.
- Safeguards: **MUST NOT** edit `.dependency-cruiser.mjs`, CI/hooks/policy,
  source/skills beyond declared docs, runner/corpus or historical evidence; no
  new engine/dependency/scanner/model/network/paid draw; no automatic policy
  promotion; leave temp repo probes removed and read-only proof intact.
- Tests: `node scripts/validate-skills.mjs --root skills`,
  `node scripts/check-evidence.mjs`, `node --test scripts/lib/*.test.mjs`,
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0167-architecture-assurance.md --base HEAD~1`;
  verify links/read-only/no unexpected files.

## Results

Implemented the bounded architecture and documentation assurance slice (exact
six declared files).

- Audit skills: `audit-code-quality` now documents read-only ArchitectureFacts /
  DebtRegister, accepted-constraint provenance/scope/tool binding, facts vs
  judgment, exact edge/rule with corrective recheck, and unknown/stale/error
  handling with no overall score; `references/architecture.md` records the same
  contract, and `audit-docs` drift mode makes DocumentationClaimSet /
  DriftReport explicit with both-sides `file:line` evidence, future
  status/intent filtering (stale claim vs intentional evolution vs future
  intent) and read-only proposals with no scanner.
- Protocol: `docs/analysis/assurance/protocol.md` freezes `kernel-inward-only`
  (provenance ADR-0008 / `docs/architecture.md` / `.dependency-cruiser.mjs:33–42`;
  scope production modules including `src/kernel/**`; binding `npm run
  boundaries`), healthy/violating/irrelevant/stale/future/true cases, exact
  read-only commands, unknown rules and dimension-level review-only comparison
  with no aggregate score or policy promotion.
- Evidence: `docs/evals/architecture-assurance.md` records executed model-free
  probes at base `d54f0cf`: healthy baseline (110 modules, 327 dependencies,
  0 violations, median 0.44 s), temporary violating kernel outward probe
  (`error kernel-inward-only: src/kernel/contracts/__tmp_probe_outward.ts →
  scripts/lib/evidence-contract.mjs`, exit 1, 0.88 s), corrective recheck after
  delete (exit 0, 0.54 s), irrelevant doc/unrelated-module probes (no finding),
  docs stale-claim / intentional-evolution / future-intent / true cases with
  `file:line` on both sides, missing-config error mapped to `unknown`, cleanup
  proven, and honest review-only baseline limits (latency/false positives/
  rework/cost `unknown`, no fabricated metrics).
- Gates: `node scripts/validate-skills.mjs --root skills` — 18 SKILL.md, all
  clear; `node scripts/check-evidence.mjs` — 6 documents, 0 errors, 0 warnings;
  `node --test scripts/lib/*.test.mjs` — 370 tests, 370 pass, 0 fail;
  `npm run boundaries` — 110 modules, 327 dependencies, 0 violations;
  `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0167-architecture-assurance.md --base HEAD~1`
  — contract holds, exact six files. No `.dependency-cruiser.mjs`,
  policy/CI/hooks, source, undeclared skill, runner/corpus or historical
  evidence change; no new engine/scanner/schema/runtime dependency/model/
  network/paid draw; temp probes removed.
