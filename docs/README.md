# Peritia documentation

This tree records Peritia's proposed product/service design baseline,
capabilities, contracts, CLI, architecture and eval harness. The `product/`
tree is the proposed product/service-design baseline for Peritia itself, not
the product docs `/bootstrap` generates in a consuming project; `architecture.md`
documents Peritia's own code architecture and is not a consuming project's
product architecture. The canonical authorities remain
[`architecture.md`](architecture.md), [`capabilities.md`](capabilities.md) and
[`glossary.md`](glossary.md); the product baseline links to them rather than
replacing them. The specs below describe edits to `skills/`, `scripts/`,
`bin/`, `src/` and the templates.

Current state: the repository ships 18 skills and the delivered V2 slices
through `V2.23.0` (activation recovery integrity and production check catalog/CI
horizon closed: observed verified-restoration vs `recovery-required` reporting
for failed apply/rollback with v1 compatibility, plus one static data-only
model-free check catalog/parity validator with mandatory CI typecheck and
NUL-safe explicit-base changed-spec enforcement, on top of V2.22.0 schema/typing
inventory and schema-tooling evaluation: read-only evidence/contract
inventory/ownership policy and isolated A/B/C schema tooling/canonicalization
spike with no-adopt recommendation/draft ADR, on top of V2.21
project-local activation apply/rollback, on top of V2.20 evidence integrity:
explicit enforced review boundary/provenance/authority, relevant evidence
binding and schema/lineage parity, and collector path/read/fingerprint/effect
hardening, on top of V2.19 first-run installation experience: explicit non-interactive
`peritia init` profile writer and project-focused read-only `peritia doctor`
with refreshed onboarding docs and truthful capability claims, on top of V2.18 exploratory activity contracts/adaptive routing, portable
experiment contract with pure model-free structural verifier, and explicit
exploration disposition/promotion protocol, on top of V2.17 bounded
audit/architecture-docs assurance, evolutionary gate lifecycle plus unapplied
Peritia proposal, reproducible ambiguous-feature model-free E1 journey
walkthrough, V2.16 declarative Capability profile model and pure deterministic
resolver, thin read-only CLI capability list/show/doctor and activation plan,
V2.15 static capability/evidence transparency, activation trial retaining
manual symlinks and measured onboarding across OpenCode -> GitHub Copilot CLI
-> Claude, V2.14 micro-decision-first discovery, proposal-only capture/handoff,
minimal evaluation/promotion protocol and model-free discovery DX evaluation,
the V2.13 pinned dependency-cruiser boundary gate, narrow pure-kernel parser
extraction, V2.12 architecture baseline/ADR-0007 and bounded TypeScript pilot,
evidence contracts, review gate, bootstrap, spec/decision contracts and
CLI0–CLI4 read-only operations). `V2.21.0` closed on 2026-12-18; `V2.22.0` closed on 2026-12-18
after delivering schema/typing inventory and tooling evaluation (SPEC-0177–SPEC-0178, #106/#108); `V2.23.0` closed on 2026-12-18 after delivering
activation recovery integrity and the model-free check catalog/CI enforcement
(SPEC-0179–SPEC-0180, #109/#110); `V2.24.0` closed on 2026-12-18 after
delivering the security baseline, durable activation recovery protocol and
cooperative project lock/race hardening (SPEC-0181–SPEC-0183, #111/#109);
`V2.25.0` closed on 2026-12-18 after delivering portable release
readiness (SPEC-0184–SPEC-0185, #71/#110/#111/#116 first slices); `V2.26.0` is
the active public docs and contributor experience horizon (SPEC-0186–SPEC-0188,
#114 slice A/#115/#113) with capabilities `pipeline`, `evidence` and `evals`.
The product
vision, principles, service blueprint and focused guides are an explicit
proposed baseline for maintainer review, not policy or a release claim. The
local CLI is delivered through CLI3 read-only/evaluation operations;
authority/apply operations and CLI4 profiles/activation remain deferred
(#88/#89). `docs/roadmap.md` is the working plan, `docs/milestones/` is the
horizon catalog and `docs/decisions/` holds accepted decisions.

## Map

| Path | Holds |
| --- | --- |
| `product/` | proposed product/service-design baseline: vision, principles, service blueprint with service-category map and value/evidence model |
| `guides/` | focused consumer guides (getting started, use cases); the detailed manual stays in README and CONTRIBUTING |
| `diagrams/` | editable diagram sources and accessible text ownership |
| `architecture.md` | canonical normative architecture rules for this repository's code (modular monolith, narrow pure kernel, purity/effects, thin CLI, dependency direction, portability) |
| `capabilities.md` | canonical static capability value sheets: problem, when to use, neural judgment, symbolic constraints, verification, result, limitations and evidence links |
| `glossary.md` | accepted domain terms, including Capability, Engineering capability and Service category |
| `roadmap.md` | the release order and its claims; not a policy |
| `decisions/` | ADRs for material project and architecture decisions (`docs/decisions/README.md`) |
| `strategy/v2/` | proposed V2 strategy references, index and reconciliation against roadmap #83; not approved policy |
| `milestones/` | release horizons: the pdlc manifest catalog, capability vocabulary and activation runbook |
| `inbox/` | raw analyses, processed in place (`status: processed`) |
| `specs/` | `SPEC-NNNN-*.md` — the durable record of why the harness changed |
| `specs/active/` | the pdlc work queue; `plan`, `prompt`, `verify` and `merge` read here |
| `analysis/` | the instruments: the data-pipeline defect and contract corpus, the frozen prose corpus the semantic-preservation oracle reads, and the controlled-language arm corpus the #26 screen consumes |
| `prompts/` | implementation prompts generated from `ready` specs |
| `evals/` | the `review-code`, `implement-from-prompt`, `write-implementation-prompt` and `pipeline-bookends` matrices, experiment records, `discriminating-cases.md`, `coverage.md`, `visual-corpus.md`, `provider-aborts.md` and the V2 evidence pages (`architecture-core.md`, `architecture-tooling.md`, `architecture-boundaries.md`, `architecture-kernel.md`, `implementation-contracts.md`, `implementation-receipts.md`, `spec-contracts.md`, `decision-*.md`, `bootstrap-*.md`, `cli-*.md`) |
| `../evals/` | the case corpus: `evals/<id>/cases.md` and `evals/<id>/fixtures/<n>/`, beside the skill roots and never staged |
| `cli.md` | local composable Peritia CLI contract (CLI0–CLI3), entry-point inventory, paid/read-only boundaries and migration map |
| `../scripts/eval.mjs` | the one eval CLI: `list`, `check`, `run`, `compare`, `inspect` |
| `integrations/` | how each agent host is wired; `opencode.md` is this kit's canonical-vs-link map and `datacontract.md` records the measured companion |
| `../runs/` | pdlc run records, one per verified cycle |

`evals/coverage.md` is the inventory: cases per skill, how each is staged, and
what has actually been measured.

## Two backlogs

- `docs/backlog/` is what `/process-inbox` and `/groom` read and write in a
  consuming project. It does not exist here.
- `backlog/` at the repo root is the working queue used to build this repo
  (`config.yml`, `tasks/task-N …`). A task becomes a spec under `docs/specs/`,
  and the spec names its source task in `source_docs`.

## The pdlc cycle

The process policy is [`pipeline.md`](pipeline.md): mode, release tier, retry
budget and the `lint`/`selftest` gates. The `lint` gate runs
`validate-skills` followed by a self-contained `npm ci` and `npm run
boundaries`, which enforces the declarative architecture rules in
`.dependency-cruiser.mjs` (ADR-0008); `selftest` stays dependency-free. A spec enters the queue as
`specs/active/SPEC-NNNN-*.md` with `status: ready`, a `task:` binding and a
`files:` list, plus `milestone:` and `capabilities:` under the active release
horizon ([`milestones/README.md`](milestones/README.md)); `pdlc plan` sees only
that queue and schedules only the active horizon. After `verify` and `merge`,
the task closes and the run record lands in `runs/`. Specs already implemented
move to `specs/` as the durable record, untouched by the cycle.

## Where to start

1. [`README.md`](../README.md) — what Peritia provides, how to try it, the
   capability map, evidence and limitations.
2. [`capabilities.md`](capabilities.md) — the canonical value sheets for each
   core capability, with evidence links and limits.
3. [`guides/getting-started.md`](guides/getting-started.md) and
   [`product/service-blueprint.md`](product/service-blueprint.md) — focused
   onboarding and the proposed product/service-design baseline.
4. [`cli.md`](cli.md) — the local CLI contract and boundaries.
5. [`CONTRIBUTING.md`](../CONTRIBUTING.md) — adding a skill or a case, and how to
   measure it.
6. [`evals/coverage.md`](evals/coverage.md) — which cases exist and which have
   evidence.
7. [`evals/review-code-matrix.md`](evals/review-code-matrix.md),
   [`evals/implement-from-prompt-matrix.md`](evals/implement-from-prompt-matrix.md),
   [`evals/write-implementation-prompt-matrix.md`](evals/write-implementation-prompt-matrix.md)
   and [`evals/pipeline-bookends-matrix.md`](evals/pipeline-bookends-matrix.md)
   — the published matrices.
8. [`architecture.md`](architecture.md) — how this repository's code is
   organized and which dependency/purity rules apply.
