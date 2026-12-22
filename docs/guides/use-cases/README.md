# Use cases

These are reproducible walkthroughs and status notes, not new evaluation
results or measured outcome claims. The compact consumer route lives in the
[README](../../../README.md#capabilities); canonical capability claims and
per-capability availability/evidence fields live in
[`docs/capabilities.md`](../../capabilities.md), with the service-category map
in the [service blueprint](../../product/service-blueprint.md) and delivery
order in the [roadmap](../../roadmap.md). This guide holds the detailed
journey/status view and the skill-trigger map relocated from the former README
use-case and skill tables ([README](../../../README.md)).

## Discover

- **Problem → outcome:** an ambiguous idea, requirement or plan becomes a
  grounded interview, confirmed decisions and explicit blockers rather than an
  invented assumption.
- **Canonical capability:** [Engineering Discovery](../../capabilities.md#engineering-discovery)
  (`find-blind-spots`, `groom-backlog`, `record-decision`).
- **Guide:** [adaptive discovery](adaptive-discovery.md) — existing skill and
  manual walkthrough; measured onboarding sessions and limits are in
  [onboarding adoption evidence](../../evals/onboarding-adoption.md). The
  model-free protocol and dogfooding baseline are in
  [discovery protocol evidence](../../evals/discovery-protocol.md); behavioral
  and outcome benefit is `inconclusive` (no paid benchmark).

## Engineer

- **Problem → outcome:** decisions, requirements and rationale survive
  handoff into implementation, with contextual judgment beyond the compiler.
- **Canonical capability:** [Intent Preservation](../../capabilities.md#intent-preservation-verified-specification-and-implementation)
  (`capture-idea`, `process-inbox`, `groom-backlog`,
  `write-implementation-prompt`, `implement-from-prompt`, `record-decision`)
  and [Engineering Expertise](../../capabilities.md#engineering-expertise-luminaries)
  (`python-luminary`, `rust-luminary`).
- **Guide:** [verified change](verified-change.md) — existing contracts with a
  model-free E1 walkthrough delivered in V2.17.0; the frozen
  [ambiguous-feature journey protocol](../../analysis/journeys/ambiguous-feature.md)
  and [model-free evidence](../../evals/ambiguous-feature-journey.md) claim
  E0/E1 reproducibility only. Live baseline-vs-Peritia outcome comparison is
  budget-gated and not run. The external consumer protocol
  ([`external-consumer.md`](../../analysis/journeys/external-consumer.md)) and
  model-free preparation evidence
  ([`external-consumer-preparation.md`](../../evals/external-consumer-preparation.md))
  freeze a real `sas-to-dbx-accelerator` journey against pinned
  `v1.1.0-preview.1`; a separately authorized one-draw-per-arm live screening
  is recorded in
  [`external-consumer-screening.md`](../../evals/external-consumer-screening.md),
  followed by a separately authorized five-valid-draw-per-arm confirmatory cell
  in
  [`external-consumer-confirmatory.md`](../../evals/external-consumer-confirmatory.md)
  (E4 bounded outcome evidence only: baseline accepted 1/5 vs hybrid 0/5 under
  the 600s ceiling; not a rate or superiority claim).
  `python-luminary` has partial recorded cases
  including a regression; the rewritten `rust-luminary` corpus is declared and
  not measured.

## Assure

- **Problem → outcome:** a change, doc set or codebase is checked against its
  intent and contracts, and claims carry evidence rather than assertions.
- **Canonical capability:** [Continuous Engineering Assurance](../../capabilities.md#continuous-engineering-assurance-verified-review-and-audits)
  (`review-code`, `audit-docs`, `audit-code-quality`, `experience-review`,
  `tighten-harness`).
- **Guide:** [verified change](verified-change.md#full-journey) step 4 covers
  evidence-bound review. The dependency-cruiser boundary gate and first pure
  kernel slice were delivered in V2.13.0; bounded architecture/documentation
  assurance was delivered in V2.17.0 and the canonical docs/diagram assurance
  checks in V2.26.0 (SPEC-0186), with evidence in
  [architecture assurance](../../evals/architecture-assurance.md) and
  [diagrams assurance](../../evals/diagrams-assurance.md). Broader continuous
  assurance (including further #42 EKC and applied gate evolution #52) remains
  open. `experience-review` is accepted on declared human review with no eval
  case or measured visual pass rate.

## Explore

- **Problem → outcome:** test an idea or spike under proportionate ceremony
  and decide explicitly whether to keep, promote or reject what was learned.
- **Canonical capability:** existing [Engineering Discovery](../../capabilities.md#engineering-discovery)
  and [Intent Preservation](../../capabilities.md#intent-preservation-verified-specification-and-implementation)
  composition plus delivered model-free exploratory activity routing,
  `ExperimentContract` structural verifier and disposition/promotion protocol
  (V2.18.0, SPEC-0169–SPEC-0171).
- **Guide:** model-free evidence is in
  [experiment contract](../../evals/experiment-contract.md) and
  [exploration disposition](../../evals/exploration-disposition.md); the
  [capability value sheet](../../capabilities.md) records `current` structural
  fixtures and `inconclusive` composition outcome. Comparative/live evaluation
  (#95) remains deferred and budget-gated, with no new skill, runner, duplicate
  store, paid draw or measured live outcome. Data modernization remains an
  optional extension planned under #72–#74, not a measured result.

## Improve

- **Problem → outcome:** start or keep a project harness coherent, tighten one
  gate with evidence, catch a branch up and see what is in flight.
- **Canonical capability:** [Bootstrap and harness](../../capabilities.md#bootstrap-and-harness-supporting-capability)
  (`bootstrap-project-harness`, `sync-branch`, `survey-inflight-work`,
  `report-project-status`, `tighten-harness`, `capture-idea`,
  `process-inbox`) and [Local CLI and evaluation](../../capabilities.md#local-cli-and-evaluation-supporting-capability).
- **Guide:** [getting started](../getting-started.md) covers first-run
  profile/doctor/plan and explicit authorized project-local activation or the
  manual per-skill fallback; bootstrap observation, plan, readiness, bounded
  apply and operational evidence are in
  [bootstrap evidence](../../evals/bootstrap-baseline.md) and the
  [capability value sheets](../../capabilities.md). The gate-lifecycle
  proposal is measured and unapplied; feedback-driven improvement remains
  experimental (#24). Pending demonstrations are never presented as measured
  outcomes.

## Skill starting points

The canonical skill inventory is [`skills.index.json`](../../../skills.index.json)
and the coverage map in [`docs/capabilities.md`](../../capabilities.md#capability-and-skill-coverage-map);
this quick trigger map is relocated from the former README table. Hosts route
by each `SKILL.md` description.

| Skill | What it does | Call it with |
| --- | --- | --- |
| `bootstrap-project-harness` | Stack detection, docs tree, `AGENTS.md`, hooks, lint limits and CI, additive and preserving existing choices | `/bootstrap` |
| `capture-idea` | Saves a raw idea in `docs/inbox`, preserving your wording | `/capture` |
| `process-inbox` | Classifies raw notes into product docs, decisions and backlog without inventing direction | `/process-inbox` |
| `groom-backlog` | Turns a backlog item into a small spec with acceptance criteria | `/groom` |
| `write-implementation-prompt` | Turns a `ready` spec into a scoped implementation prompt with `spec_sha`/`contract_sha` | `/prompt` |
| `implement-from-prompt` | Builds it, tests it, checks the contract/receipt helpers when present, and records honest closeout | `/implement` |
| `python-luminary` | Python implementation/refactoring/review with a bundled scan and `file:line` findings (draft; partial case evidence) | name the skill |
| `rust-luminary` | Rust judgment above the compiler with a read-only scan (draft; declared, not measured for the rewritten corpus) | name the skill |
| `review-code` | Reviews a diff/PR against its spec and returns APPROVE or REJECT with evidence | `/review-code` |
| `experience-review` | Read-only UX/accessibility review from DOM/axe/browser evidence; four certainty labels and partial coverage when no preview is reachable | `/experience-review` |
| `find-blind-spots` | Adaptive, repository-grounded interview that resolves material design branches one at a time | `/blind-spots` |
| `audit-docs` | Read-only drift and contradiction audit of a product's docs | `/docs-check` |
| `record-decision` | Records an ADR with context, decision, alternatives and consequences | `/record-decision` |
| `tighten-harness` | Proposes one small gate ratchet backed by evidence; config changes only | `/tighten-harness` |
| `survey-inflight-work` | Surveys branches, worktrees and PRs; reports overlap, blockers and landing order | `/inflight` |
| `sync-branch` | Brings a branch up to date safely: fetch, ff/rebase/merge, stop on conflict, gates | `/sync-branch` |
| `report-project-status` | One-page status from issues, backlog, specs and CI with at most three next steps | `/status` |
| `audit-code-quality` | Read-only coupling/duplication/debt audit with a ranked register, no score | `/quality-check` |

Do not present pending demonstrations as measured outcomes. The model-free
walkthrough claims only E0/E1 reproducibility, not live model behavior or
outcome superiority.
