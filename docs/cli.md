# Peritia CLI

Status: **CLI0** (`V2.7.0`, issue #85). One local, dependency-free entry point
forwarding the smallest model-free operations to the existing scripts. The
legacy `scripts/*.mjs` entry points remain authoritative and unchanged.

## Runtime and entry point

- Node 24 ESM (same as CI; `package.json` `engines.node: ">=24"`; tested on
  v24.22.3). No dependencies, registry release or global install.
- Entry point: `bin/peritia.mjs`, exposed in the local package as
  `bin.peritia`. In a checkout run it with `./bin/peritia.mjs` or
  `node bin/peritia.mjs`.
- Help and version are model-free:
  - `peritia --help`, `-h`, `help`
  - `peritia --version`, `-v` (reads local `package.json` version)
  - `peritia eval --help`, `peritia eval list --help`, `peritia eval check --help`
  - `peritia skill --help`, `peritia skill lint --help`

## CLI contract

- **Shape:** noun + verb (`peritia <noun> <verb> ...`), dispatched by a small
  static table. Only the CLI0 commands below are dispatched; unsupported nouns,
  verbs and options fail with exit 2 on stderr without starting a child.
- **Forwarding:** argv arrays are passed to `process.execPath` with
  `scripts/eval.mjs` or `scripts/validate-skills.mjs`; no shell, no string
  interpolation, no flag rewriting. Child stdout/stderr are inherited unchanged;
  child exit codes are preserved; a child signal is re-raised on the wrapper.
- **Output:** help/version and successful child output go to stdout; wrapper
  diagnostics go to stderr. No banner, ANSI, prompt or extra JSON wrapper; no
  fake JSON on operations without a verified machine contract.
- **Root/path semantics:** relative paths resolve from the caller's current
  directory exactly as in the legacy scripts. `eval` forwards `--root <path>`
  unchanged; omitting it preserves `eval.mjs`'s legacy installed-root discovery.
  `skill lint` requires exactly `--root <path>` and forwards it to
  `validate-skills.mjs`. Use absolute paths when invoking from outside the
  repository.
- **Read-only/model-free:** `eval list`, `eval check` and `skill lint` never
  call a model or network. Paid/model eval operations are not exposed in CLI0.

### CLI0 commands

| Command | Forwards to | Notes |
| --- | --- | --- |
| `peritia eval list [skill]` | `scripts/eval.mjs list [...]` | accepts existing flags `--root <path>`, `--case <n>`, `--tag <list>`, `--level <level>`, `--json`; legacy validation/exit codes preserved |
| `peritia eval check [skill]` | `scripts/eval.mjs check [...]` | accepts existing flags `--root <path>`, `--case <n>`, `--tag <list>`, `--json`; parses/validates/dry-stages fixtures, no model |
| `peritia skill lint --root <path>` | `scripts/validate-skills.mjs --root <path>` | requires `--root`; rejects unknown/duplicate options at the wrapper (exit 2); paths with spaces stay one argv element |

### Consumer example

From a local checkout, maintainer/agent running catalog discovery and
validation without a model or install:

```sh
node bin/peritia.mjs eval list --root skills --json
node bin/peritia.mjs eval check --root skills
node bin/peritia.mjs skill lint --root skills
```

From another directory with an absolute root:

```sh
node /path/to/peritia/bin/peritia.mjs eval check --root /path/to/peritia/skills
node /path/to/peritia/bin/peritia.mjs skill lint --root /path/to/peritia/skills
```

## Legacy entry-point inventory (29 non-test top-level scripts)

Recorded before adding the wrapper; all rows remain unchanged. `check-staleness.test.mjs`
is the one top-level `*.test.mjs` and is a node:test file, not an entry point.
Classes: **public** = reusable capability/checker for maintainers or agents;
**maintainer** = repository publication/CI/inventory/analysis helper;
**experiment** = local research/measurement tool, not a promoted capability.

| Script | Class | Main callers | Flags / I/O / exits | Side effects, root, model/network |
| --- | --- | --- | --- | --- |
| `audit-eval-economics.mjs` | maintainer | docs/economics evidence | `--store <dir>`, `--json`, `--help`; report stdout; exit 0 (missing store unknown) or 2 | reads stored eval runs only; default `~/.local/share/opencode/evals/runs`; no model/network |
| `backlog-comment.mjs` | maintainer | agents, backlog workflow docs | `<TASK-ID> <text>`, `--dir <path>`, `--at <iso>`, `--dry-run`, `--help`; stdout; exit 0/1/2 | writes task comment file unless `--dry-run`; default `backlog/tasks` relative cwd; no model/network |
| `check-controlled-language.mjs` | maintainer | controlled-language tests/docs | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only corpus/surfaces; relative path cwd; no model/network |
| `check-correction-corpus.mjs` | maintainer | correction-learning evidence | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-decision-corpus.mjs` | maintainer | semantic-decisions evidence | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-decision-replay.mjs` | maintainer | semantic-decisions replay evidence | `<replay-dir>`, `--help`; report stdout; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-discovery-protocol.mjs` | public | discovery protocol tests/docs/agents | `--corpus <path>`, repeated `--transcript <path>`, `--json`, `--help`; text/JSON stdout; exit 0/1/2 | read-only; cwd paths, default corpus `docs/analysis/discovery/scenarios.json`; no model/network |
| `check-eval-run.mjs` | public | publication/evidence workflows, docs | `<run-dir>...`, `--help`; report stdout; exit 0/1/2 | read-only eval store; cwd paths; no model/network |
| `check-evidence.mjs` | maintainer | selftest, docs publication checks | `--store <dir>`, `--strict`, `--json`, `--help`; findings stdout; exit 0/1/2 | reads coverage/matrix docs + store; default repo docs cwd + store home; no model/network |
| `check-prose.mjs` | maintainer | prose corpus/evidence | `<corpus-dir>`, `--help`; JSON stdout + summary stderr; exit 0/1/2 | read-only; cwd path; no model/network |
| `check-review-gate.mjs` | public | review-gate integration/tests/docs | `--input` or `--packet/--findings/--verdict`, `--trusted-producer`, `--authorized-exception`, `--now`, `--json`, `--help`; JSON/text stdout; exit 0/2 | read-only files; cwd paths; no model/network |
| `check-sensor-parity.mjs` | maintainer | selftest, CI, bootstrap docs | no flags; summary stdout; exit 0/1 | reads fixtures and spawns JS/Python doc sensors; repo-relative paths; no model/network |
| `check-staleness.mjs` | maintainer | coverage/staleness audit | `--check`, `--store <dir>`, `--coverage <file>`, `--skills <dir>`, `--json`, `--help`; report stdout; exit 0/1/2 | read-only store/coverage/skills; defaults cwd + home; no model/network |
| `check-tdd-signature.mjs` | public | eval-run evidence reader | `<run-dir>...`, `--json`, `--help`; report stdout; exit 0/2 | read-only transcripts/run dirs; cwd paths; no model/network |
| `classify-eval.mjs` | experiment | local classification research | `--methods`, `--labels`, `--model`, `--base-url`, `--json`, `--help`; report stdout; exit 0/1/2 | reads local labels/notes; local HTTP model endpoint only (not paid runner); no repo writes |
| `compress-eval.mjs` | experiment | log-compression research | `--model`, `--base-url`, `--limit`, `--json`, `--help`; report stdout; exit 0/1/2 | temp fixtures; local HTTP model endpoint; temp cleanup |
| `compress.mjs` | experiment | log-compression research | `--model`, `--base-url`, `--limit`, `--max-digest`, `--context`, `--heuristic`, `--dry-run`, `--json`, `--help`; selection stdout; exit 0/1/2 | reads file/stdin; local HTTP model only unless `--heuristic`/`--dry-run`; no writes |
| `deviant-eval.mjs` | experiment | log-compression edge-case research | no flags; table stdout, progress stderr; exit 0, 1 on other error, 2 when model endpoint unavailable | fresh fixtures in memory/temp; local HTTP model; no durable writes |
| `eval.mjs` | public | package scripts, hooks, CI, docs, skills, agents | `list/check/run/compare/inspect` + many flags (`--root`, `--model`, `--json`, etc); text/JSON stdout; exit 0/1/2 | `list`/`check` read-only (check dry-stages); `run`/`compare` use models/opencode and write runs under `~/.local/share/opencode/evals`; root `--root` or installed roots; model/network only for paid ops |
| `related-eval.mjs` | experiment | related-work index research | `[model...]`, `--base-url`, `--limit`, `--top`, `--root`, `--json`, `--help`; report stdout; exit 0/1/2 | builds cache/index; local HTTP embedder; cwd/root paths |
| `related-log.mjs` | experiment | grooming related-work log | `--item`, `--opened`, `--outcome`, `--hits`, `--note`, `--path`, `--report`, `--json`, `--help`; report stdout; exit 0/1/2 | appends log (default `docs/evals/related-outcomes.jsonl`); spawns `related.mjs` unless `--hits`; local embedder via related |
| `related.mjs` | experiment | related-work advisory tool | `<query...>`, `--status`, `--rebuild`, `--root`, `--sources`, `--top`, `--model`, `--base-url`, `--strict`, `--refresh`, `--no-lexical`, `--json`, `--help`; ranking stdout; exit 0/1/2 | writes index/cache; local HTTP embedder; cwd/root paths |
| `review-packet.mjs` | public | review-code integration/tests/docs | `--repo`, `--base`, `--head`, `--spec`, `--checks`, `--receipt`, `--trusted-producer`, `--created-at`, `--id`, `--json`, `--help`; JSON/text stdout; exit 0/1/2 | read-only source/git; runs caller-supplied check descriptors; cwd-relative repo paths; no model/network |
| `run-controlled-language-screen.mjs` | experiment | controlled-language screen evidence | `--dry-run`/`--run`, `--page <path>`, `--out <path>`, `--concurrency <n>`, `--fresh`, `--json`, `--help`; plan/result stdout (JSON with `--json`), diagnostics stderr; exit 0 dry-run/complete, 1 incomplete/aborted/error, 2 usage/gate refusal/wrong cwd/dirty tree/unreadable state | `--dry-run` model-free/read-only; `--run` budget-gated paid eval/model, temp worktrees/state and writes `--out` doc; requires matching budget block |
| `run-review-enforcement-e3.mjs` | experiment | review E3 evidence | `--dry-run`/`--run`, `--arm A|B|both`, `--page <path>`, `--concurrency <n>`, `--json`, `--help`; plan/result stdout (JSON with `--json`), diagnostics stderr; exit 0 dry-run/complete, 1 eval/checkout-change/error, 2 usage/gate refusal/missing page/unreadable state | `--dry-run` model-free/read-only; `--run` budget-gated paid eval/model and temp state/runs; requires matching budget block |
| `spec-check.mjs` | public | CI, pdlc pre-merge, docs, agents | `--spec <path>`, `--base <ref>`, `--json`, `--help`; text/JSON stdout; exit 0/1/2 | read-only spec/corpus + git diff; cwd path/repo root; no model/network |
| `spec-contract.mjs` | public | readiness helper/docs/tests | `--spec <path>`, `--json`, `--help`; text/JSON stdout; exit 0/2 (readiness is data) | read-only projection; cwd path; no model/network |
| `stability-eval.mjs` | experiment | stability research | `--runs`, `--target`, `--model`, `--base-url`, `--json`, `--help`; report stdout; exit 0/1/2 | temp files; local HTTP model endpoint; no repo writes |
| `validate-skills.mjs` | public | package lint, hooks, CI, docs, agents | `[--root <path>] [--max-desc <n>]`; report stdout; exit 0/1 | read-only roots; without `--root` scans user skill roots; `--root` enables git-tracked filter; no model/network |

No duplicate tool or new evidence schema is added by CLI0; the wrapper owns only
dispatch, help/version, root validation for `skill lint` and child lifecycle.

## Migration map

| Slice | Issue | Status | Command surface | Existing scripts |
| --- | --- | --- | --- | --- |
| CLI0 | #85 | **this slice** | `peritia eval list`, `peritia eval check`, `peritia skill lint --root <path>` | `eval.mjs` list/check, `validate-skills.mjs` |
| CLI1 | #86 | later, own spec | evidence/review validate/collect/gate with verified JSON | `check-review-gate`, `review-packet`, `check-eval-run`, `check-evidence` |
| CLI2 | #87 | later, own spec | full eval run/compare/inspect + model-free analysis/economics | `eval.mjs` paid ops, `audit-eval-economics`, related model-free tools |
| CLI3 | #88 | later, own spec | spec/bootstrap read-only assessment then plan/apply only with authority | `spec-check`, `spec-contract`, bootstrap observe/plan/apply contracts (#39/#40/#52) |
| CLI4 | #89 | later, own spec | capability profiles/activation after #68–#71 evidence | distribution/activation backend only when selected |

Legacy scripts remain the implementation and callers during and after CLI0;
later slices must add parity/authority tests and cannot silently change legacy
flags, outputs or exit codes.
