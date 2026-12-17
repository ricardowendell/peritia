---
id: SPEC-0159
title: Shared minimal evaluation and promotion protocol slice
status: implemented
priority: high
milestone: V2.14.0
capabilities:
  - pipeline
  - design
  - evals
task: TASK-181
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-181 - evals-establish-a-minimal-discriminating-evaluation-and-promotion-protocol-slice.md
  - https://github.com/ricardowendell/peritia/issues/65
  - https://github.com/ricardowendell/peritia/issues/99
  - https://github.com/ricardowendell/peritia/issues/102
  - https://github.com/ricardowendell/peritia/issues/95
  - docs/product/vision.md
  - docs/product/principles.md
  - docs/product/value-and-evidence.md
  - docs/product/service-blueprint.md
  - docs/evals/coverage.md
  - docs/evals/evaluation-economics.md
  - docs/evals/discriminating-cases.md
related_decisions:
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
depends_on: []
blocks:
  - SPEC-0160-discovery-dx-evaluation
files:
  - docs/evals/evaluation-protocol.md
  - docs/product/value-and-evidence.md
  - docs/specs/active/SPEC-0159-evaluation-protocol-promotion-slice.md
tests:
  - node scripts/check-evidence.mjs
  - node --test scripts/lib/evals/*.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/check-sensor-parity.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0159-evaluation-protocol-promotion-slice.md
---

# SPEC-0159: Shared minimal evaluation and promotion protocol slice

> **Cross-cutting prerequisite for evaluation-dependent slices (#65,
> #99/#102/#95).** Consolidates the existing E0–E4, clean-draw and
> promotion/stop rules into one canonical protocol document for reuse, while
> leaving the broader #65 economics, execution-selection and runner work open.
> Docs-only; no runner/schema/historical-evidence rewrite.

## Purpose

The progression needs one shared, canonical protocol before #99 (discovery DX),
#102 (end-to-end journey evidence) and #95 (exploratory evaluation) each
describe sampling, claims or promotion. Existing rules are spread across the
product value/evidence model, coverage inventory, evaluation-economics audit,
discriminating-cases notes and frozen discovery protocol. This slice extracts a
minimal #65-compatible protocol for evaluation layers, clean draws, provenance
and promotion/stop decisions, preserving existing evidence and runner
conventions, and leaves the broader #65 work open.

## User Outcome

An evaluator or maintainer can point to one canonical protocol for what E0–E4
layers mean and may claim, when a screening count becomes evidence, which
provenance/matched-arm/oracle conditions must hold, how unknown/negative/
inconclusive results are recorded, and what a promotion or stop decision
requires. #99/#102/#95 reference that protocol instead of inventing local
sampling or promotion rules, and existing evaluation evidence remains untouched.

## Scope

- **F0 — canonical minimal protocol (`docs/evals/evaluation-protocol.md`).**
  Reconcile existing conventions from `docs/product/value-and-evidence.md`,
  `docs/evals/coverage.md`, `docs/evals/evaluation-economics.md`,
  `docs/evals/discriminating-cases.md` and the frozen discovery protocol before
  writing; do not duplicate their inventories/history. Define:
  - **E0–E4 layers and claim boundaries:** E0 deterministic contract/predicate
    tests; E1 model-free replay; E2 bounded semantic decisions; E3 full skill
    behavior; E4 cross-skill workflows/real tasks/outcomes. State what each
    supports and cannot support; never substitute a lower tier for
    routing/integration evidence; separate conformance, behavior and outcome
    evidence; deterministic pass is not behavioral measurement and a model judge
    cannot rescue failed deterministic evidence; keep unknown explicit.
  - **Arms, provenance and oracles:** matched baseline/control/candidate arms;
    pin model/provider/settings, host, repo snapshot/context, skill/contract/
    oracle hashes and task criteria; use execution and grading identity;
    freeze confirmatory criteria/oracle before confirmatory runs; isolate
    fixtures and exclude oracle/skill leakage; treat missing/failed/aborted/
    contaminated/stale runs as not passes; mark unavailable telemetry/
    aggregation `unknown`; preserve cleanliness/denied-draw distinctions.
  - **Draws and evidence classes:** screening uses 1–4 draws and is not
    evidence/promotion; evidence requires at least five clean draws per arm
    under the recorded protocol (or explicit unresolved status); no rate,
    precision, generalization or superiority claim beyond the sample; separate
    scripted/recorded transcripts from live human/model sessions; report
    sample, exclusions, order/learning effects, individual cases and
    uncertainty; independent/human review for semantic quality where
    deterministic checks cannot decide.
  - **Promotion, stop and retention:** predeclare practical improvement
    criteria and critical-regression guards (for example missed critical
    decisions/clauses, false readiness, unauthorized writes/consent loss,
    critical guarantee loss); compare per-case tradeoffs and Pareto results,
    not a fabricated aggregate score; a candidate that separates in screen may
    proceed to confirmatory/held-out evaluation only as explicitly authorized;
    promotion requires a human decision at the owning policy/issue/horizon gate
    and never happens automatically from an eval run; inconclusive, regressing
    or non-separating candidates iterate or retain the baseline; do not weaken
    a mandatory control to make an evaluation pass; preserve negative/
    inconclusive/stale history and narrow/retire controls only after
    authorization.
  - **Consumers and open remainder:** show how #99/#102/#95 cite this protocol;
    explicitly leave broader #65 economics, targeted selection and runner work
    to future authorized slices; no new runner or schema.
- **F1 — route the product model to the protocol
  (`docs/product/value-and-evidence.md`).** Add a concise link from the
  existing promotion/evidence model to `docs/evals/evaluation-protocol.md` as
  the shared minimal protocol; keep its proposed-baseline status and avoid
  duplicating the full protocol text.

## Non-Goals

- Rewriting the evaluation runner, schemas, coverage/matrix history, frozen
  discovery corpus/protocol, historical evidence or existing results; no new
  evaluation system, store, judge or paid run.
- Completing broader #65 work (economics execution-selection improvements,
  corpus tagging, runner optimization, promotion automation) or changing
  policy/horizon/gate authority in this slice.
- New skill, runtime, dependency, plugin or generic schema; automatic
  policy/claim promotion or automatic capability activation.
- Paid/model/network draws, new active horizon or release tag.

## Acceptance Criteria

1. `docs/evals/evaluation-protocol.md` defines E0–E4 evaluation layers and their
   claim boundaries; clean-draw/screening thresholds and evidence classes;
   matched-arm/provenance/oracle/unknown-telemetry/isolation rules; and
   preservation of negative, inconclusive, stale and historical results,
   without rewriting or contradicting existing evidence docs.
2. The protocol defines promotion and stop rules: predeclared practical
   improvement criteria and critical-regression guards, per-case tradeoffs/
   Pareto comparison rather than fabricated aggregates, human promotion/policy
   authority, and retain/iterate/stop behavior for inconclusive or regressing
   candidates; no automatic promotion or weakening of mandatory controls.
3. The document states its relationship to existing `coverage.md`,
   `evaluation-economics.md`, `discriminating-cases.md` and
   `docs/product/value-and-evidence.md`, names #99/#102/#95 as consumers, and
   keeps broader #65 work open; the product model links to it without
   duplicating its text.
4. All listed gates pass, historical evidence/runner/schema/policy/milestones
   remain untouched, and only the declared docs/spec files change; no paid/
   model/network draw, runtime dependency or release tag is created.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** provide one canonical minimal protocol covering E0–E4
  boundaries, clean draws/screening, matched arms/provenance/oracles, negative/
  unknown retention and human promotion/stop rules; **MUST** preserve existing
  runner/schema/history and leave broader #65 open; **MUST NOT** create a new
  evaluation system, automatic promotion or policy change. **SHOULD** link the
  existing product value/evidence model to the protocol.
- Entities: E0–E4 evaluation layers, screening vs clean draws, arm/baseline/
  control, provenance/execution/grading identity, independent oracle, held-out,
  contamination/leakage, negative/inconclusive/stale/unresolved, critical
  regression guard, Pareto/per-case tradeoffs, human promotion/stop decision,
  broader #65 remainder.
- Approach: read/reconcile existing conventions; write a concise canonical
  protocol doc; link product model; run evidence/parity/lib/spec gates; record
  Results.
- Structure: `docs/evals/evaluation-protocol.md`, the promotion/evidence link
  in `docs/product/value-and-evidence.md`, and this spec; no code/schema/
  historical evidence changes.
- Operations: extract existing rules into structured sections; cross-reference
  authorities; add consumer guidance (#99/#102/#95); verify links/gates;
  update Results.
- Norms: concise English docs, use existing glossary terms/evidence vocabulary,
  no duplicate inventories, no claim of new measurements; design principles —
  Evidence over assertion, Honest degradation, Proportionality, Human
  authority, Empirical improvement and Existing tools first respected (no
  automatic promotion, no aggregate scoring, reuse existing records).
- Safeguards: **MUST NOT** edit coverage/matrix history, frozen discovery
  protocol/corpus, runner/schema, policies/milestones, prior evidence or
  active horizon; no paid/model/network action, no new runtime/dependency or
  release tag; treat absent/unknown data as unknown.
- Tests: `node scripts/check-evidence.mjs`, eval-lib and lib suites, sensor
  parity, spec-check; link/cross-reference inspection; confirm only declared
  docs/spec files changed.

## Results

Implemented 2026-12-17 without changing the runner, schemas, historical
evidence, policies or active horizon.

- `docs/evals/evaluation-protocol.md` records the canonical minimal shared
  protocol: E0–E4 layers and claim boundaries; matched arms/provenance/
  execution-grading identity/oracle/held-out/isolation/contamination/unknown
  telemetry; screening (1–4 draws) versus evidence (at least five clean draws
  per arm) and unresolved/negative/inconclusive/stale retention; predeclared
  practical criteria and critical-regression guards with per-case/Pareto
  comparison, human promotion/policy authority and retain/iterate/stop rules;
  consumer guidance for #99/#102/#95; and the broader #65 remainder explicitly
  left open. It links existing authorities (`coverage.md`,
  `evaluation-economics.md`, `discriminating-cases.md`, discovery
  `protocol.md`, product value/evidence) without duplicating their inventories.
  It preserves the denied-only draw distinction (a denied-only draw is clean and
  has `deniedDraws` counted, unlike a contaminated read) and cites the
  SPEC-0047 `bootstrap-project-harness` #19 four-clean-draw base as historical
  recorded scope, not precedent for new claims.
- `docs/product/value-and-evidence.md` links the protocol from Promotion
  without duplicating its text or changing proposed-baseline status.
- Gates: `node scripts/check-evidence.mjs` 6 documents/0 errors/0 warnings;
  `node --test scripts/lib/evals/*.test.mjs` 575 pass; `node --test
  scripts/lib/*.test.mjs` 327 pass; `node scripts/check-sensor-parity.mjs` 2/2
  fixtures; `node scripts/spec-check.mjs --spec
  docs/specs/active/SPEC-0159-evaluation-protocol-promotion-slice.md` contract
  holds. Only declared files changed; no paid/model/network draw or tag.
