# Peritia documentation

This tree records changes to Peritia's capabilities, contracts, CLI and eval
harness. It is not the product-doc tree that `/bootstrap` creates in a
consuming project: there is no `product/`, `principles/`, `experience/`,
`system/` or `WORKFLOW.md` here. `architecture.md` in this tree documents
Peritia's own code architecture; it is not a consuming project's product
architecture. The specs below describe edits to `skills/`, `scripts/`,
`bin/`, `src/` and the templates.

Current state: the repository ships 18 skills and the delivered V2 slices
through `V2.13.0` (pinned dependency-cruiser boundary gate, narrow pure kernel
Markdown/frontmatter parser extraction, and the V2.12 architecture baseline/
ADR-0007 and bounded TypeScript pilot, on top of evidence contracts, review
gate, bootstrap, spec/decision contracts and CLI0–CLI3). `V2.13.0` closed on
2026-12-17 and the next horizon awaits a human policy commit. The local CLI is
delivered through CLI3
read-only/evaluation operations; authority/apply operations and CLI4
profiles/activation remain deferred (#88/#89). `docs/roadmap.md` is the
working plan, `docs/milestones/` is the horizon catalog and `docs/decisions/`
holds accepted decisions.

## Map

| Path | Holds |
| --- | --- |
| `architecture.md` | normative architecture rules for this repository's code (modular monolith, purity/effects, thin CLI, dependency direction, portability) |
| `capabilities.md` | static capability value sheets: problem, when to use, neural judgment, symbolic constraints, verification, result, limitations and evidence links |
| `roadmap.md` | the release order and its claims; not a policy |
| `decisions/` | ADRs for material project and architecture decisions (`docs/decisions/README.md`) |
| `strategy/v2/` | proposed V2 strategy references, index and reconciliation against roadmap #83; not approved policy |
| `milestones/` | release horizons: the pdlc manifest catalog, capability vocabulary and activation runbook |
| `inbox/` | raw analyses, processed in place (`status: processed`) |
| `specs/` | `SPEC-NNNN-*.md` — the durable record of why the harness changed |
| `specs/active/` | the pdlc work queue; `plan`, `prompt`, `verify` and `merge` read here |
| `analysis/` | the instruments: the data-pipeline defect and contract corpus, the frozen prose corpus the semantic-preservation oracle reads, and the controlled-language arm corpus the #26 screen consumes |
| `prompts/` | implementation prompts generated from `ready` specs |
| `evals/` | the `review-code`, `implement-from-prompt`, `write-implementation-prompt` and `pipeline-bookends` matrices, experiment records, `discriminating-cases.md`, `coverage.md`, `visual-corpus.md`, `provider-aborts.md` and the V2 evidence pages (`architecture-core.md`, `implementation-contracts.md`, `implementation-receipts.md`, `spec-contracts.md`, `decision-*.md`, `bootstrap-*.md`, `cli-*.md`) |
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
2. [`capabilities.md`](capabilities.md) — the value sheet for each core
   capability, with evidence links and limits.
3. [`cli.md`](cli.md) — the local CLI contract and boundaries.
4. [`CONTRIBUTING.md`](../CONTRIBUTING.md) — adding a skill or a case, and how to
   measure it.
5. [`evals/coverage.md`](evals/coverage.md) — which cases exist and which have
   evidence.
6. [`evals/review-code-matrix.md`](evals/review-code-matrix.md),
   [`evals/implement-from-prompt-matrix.md`](evals/implement-from-prompt-matrix.md),
   [`evals/write-implementation-prompt-matrix.md`](evals/write-implementation-prompt-matrix.md)
   and [`evals/pipeline-bookends-matrix.md`](evals/pipeline-bookends-matrix.md)
   — the published matrices.
7. [`architecture.md`](architecture.md) — how this repository's code is
   organized and which dependency/purity rules apply.
