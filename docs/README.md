# Peritia documentation

This tree records changes to Peritia's skills, contracts and eval harness.
It is not the product-doc tree that `/bootstrap` creates in a consuming project:
there is no `product/`, `principles/`, `experience/`, `system/`,
`architecture.md` or `WORKFLOW.md` here, because this repo has no product to
document. The specs below describe edits to `skills/`, `scripts/` and the
templates.

## Map

| Path | Holds |
| --- | --- |
| `roadmap.md` | the release order and its claims; not a policy |
| `decisions/` | ADRs for material project and architecture decisions (`docs/decisions/README.md`) |
| `strategy/v2/` | proposed V2 strategy references, index and reconciliation against roadmap #83; not approved policy |
| `milestones/` | release horizons: the pdlc manifest catalog, capability vocabulary and activation runbook |
| `inbox/` | raw analyses, processed in place (`status: processed`) |
| `specs/` | `SPEC-NNNN-*.md` — the durable record of why the harness changed |
| `specs/active/` | the pdlc work queue; `plan`, `prompt`, `verify` and `merge` read here |
| `analysis/` | the instruments: the data-pipeline defect and contract corpus, the frozen prose corpus the semantic-preservation oracle reads, and the controlled-language arm corpus the #26 screen consumes |
| `prompts/` | implementation prompts generated from `ready` specs |
| `evals/` | the `review-code`, `implement-from-prompt`, `write-implementation-prompt` and `pipeline-bookends` matrices, experiment records, `discriminating-cases.md`, `coverage.md`, `visual-corpus.md` and the `provider-aborts.md` audit |
| `../evals/` | the case corpus: `evals/<id>/cases.md` and `evals/<id>/fixtures/<n>/`, beside the skill roots and never staged |
| `cli.md` | local composable Peritia CLI contract, entry-point inventory and migration map |
| `../scripts/eval.mjs` | the one eval CLI: `list`, `check`, `run`, `compare`, `inspect` |
| `integrations/` | how each agent host is wired; `opencode.md` is this kit's canonical-vs-link map |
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
budget and the `lint`/`selftest` gates. A spec enters the queue as
`specs/active/SPEC-NNNN-*.md` with `status: ready`, a `task:` binding and a
`files:` list, plus `milestone:` and `capabilities:` under the active release
horizon ([`milestones/README.md`](milestones/README.md)); `pdlc plan` sees only
that queue and schedules only the active horizon. After `verify` and `merge`,
the task closes and the run record lands in `runs/`. Specs already implemented
move to `specs/` as the durable record, untouched by the cycle.

## Where to start

1. [`README.md`](../README.md) — what the skills are and how they are evaluated.
2. [`CONTRIBUTING.md`](../CONTRIBUTING.md) — adding a skill or a case, and how to
   measure it.
3. [`evals/coverage.md`](evals/coverage.md) — which cases exist and which have
   evidence.
4. [`evals/review-code-matrix.md`](evals/review-code-matrix.md),
   [`evals/implement-from-prompt-matrix.md`](evals/implement-from-prompt-matrix.md),
   [`evals/write-implementation-prompt-matrix.md`](evals/write-implementation-prompt-matrix.md)
   and [`evals/pipeline-bookends-matrix.md`](evals/pipeline-bookends-matrix.md)
   — the published matrices.
