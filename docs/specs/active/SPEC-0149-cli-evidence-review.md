---
id: SPEC-0149
title: The local Peritia CLI exposes evidence and review operations with preserved contracts and assessment boundaries
status: implemented
priority: high
task: TASK-171
milestone: V2.10.0
capabilities:
  - pipeline
  - evidence
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-171 - cli-expose-evidence-and-review-operations-through-the-local-Peritia-CLI.md
  - https://github.com/ricardowendell/peritia/issues/86
  - docs/milestones/V2.10.0.md
  - docs/cli.md
  - contracts/review/README.md
  - docs/specs/active/SPEC-0143-composable-cli-foundation.md
depends_on:
  - SPEC-0143-composable-cli-foundation
blocks: []
files:
  - docs/cli.md
  - bin/peritia.mjs
  - scripts/lib/cli.test.mjs
  - docs/evals/cli-evidence-review.md
  - docs/specs/active/SPEC-0149-cli-evidence-review.md
tests:
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0149-cli-evidence-review.md
  - node scripts/check-sensor-parity.mjs
---

# SPEC-0149: The local Peritia CLI exposes evidence and review operations with preserved contracts and assessment boundaries

> **V2.10.0 stretch slice (CLI1, #86).** Groomed 2026-12-17 under active horizon
> `V2.10.0`. Extends only the static dispatch/help table in `bin/peritia.mjs`
> over four existing public scripts; no new schema, review engine, policy, legacy
> flag/output change, dependency, paid draw or tag.

## Purpose

`docs/cli.md` defines the CLI noun+verb contract and maps CLI1 to
`review-packet`, `check-review-gate`, `check-eval-run` and `check-evidence`, but
only CLI0 commands are dispatched today. This slice inventories their inputs and
trust boundaries, exposes the four operations through `bin/peritia.mjs` with
preserved legacy stdout/stderr/exit/signal parity, documents clearly what is
read-only assessment versus the explicit fail-closed gate, and proves it with
real `contracts/review/fixtures` parity/dogfooding and one consumer example.

## Scope

- **F0 — inventory, trust boundaries and docs first.** Update `docs/cli.md` to
  CLI1: list the four wrapped legacy scripts and their verified inputs/JSON
  contracts (review fixture/`packet`+`findings`+`verdict` files and optional
  trusted producers/authorized exceptions; eval-run directories; evidence
  docs/store), root/path and stdin/stdout semantics (no invented stdin/JSON
  protocol or flag rewriting; inherited stdio), trust boundaries (caller-supplied
  check commands in `review-packet` are legacy behavior the wrapper adds no
  trust to; `check-review-gate` trusts only caller-supplied
  `--trusted-producer`/`--authorized-exception`; wrapper never grants trust,
  approves, merges or changes policy), the assessment-vs-explicit-gate
  distinction (`review packet` collects evidence only; `review gate` is the pure
  fail-closed `ReviewGateDecision`; `evidence run`/`evidence audit` are
  read-only assessments/audits, not gate decisions or permission), updated
  command table, consumer example and a note that the five V2.8/V2.9 public
  helpers added after the CLI0 29-script inventory are not wrapped by CLI1.
- **F1 — static dispatch/help extension.** Extend `bin/peritia.mjs`:
  - commands `peritia review packet [...]` → `scripts/review-packet.mjs`,
    `peritia review gate [...]` → `scripts/check-review-gate.mjs`,
    `peritia evidence run [...]` → `scripts/check-eval-run.mjs`,
    `peritia evidence audit [...]` → `scripts/check-evidence.mjs`; forward argv
    arrays unchanged without shell, flag rewriting or JSON wrapping; inherit
    stdio and preserve child exits/signals; a child failure prints no wrapper
    banner; unsupported nouns/verbs/options still exit 2 on stderr without
    starting a child;
  - wrapper-owned model-free help for root, `review`, `review packet`,
    `review gate`, `evidence`, `evidence run`, `evidence audit` plus existing
    eval/skill help; `--help`/`-h` never starts a child; version unchanged;
  - keep no writes/model/network/shell behavior in the wrapper; imports remain
    `node:child_process`, `node:fs`, `node:path`, `node:url`.
- **F2 — tests, evidence and dogfooding.** Extend `scripts/lib/cli.test.mjs`
  with: help/version cases for all new commands; wrapper-exit-2 invalid
  usage cases; exact parity (`status`, `stdout`, `stderr`) with legacy scripts
  on all real `contracts/review/fixtures/*.json` cases (healthy allow, red
  required/model approve deny, forged/untrusted deny, stale deny, changed
  required subject deny, scope violation deny, missing AC coverage incomplete,
  optional-check failing, unauthorized exception, authorized exception
  requires_approval, valid reused receipt, semantic reject deny, blocking
  finding approve deny), malformed JSON/missing file/unknown-option errors
  (legacy exit 2 parity), paths with spaces and invocation from outside the
  repo; parity for `review packet` on an isolated temp git repo (fixed
  `--created-at`/`--id`), `evidence run` on temp run dirs (unreadable and
  readable/assessment findings), and `evidence audit --json` with a temp
  empty store; verify target fixture/spec/run trees unchanged and read-only;
  retain the wrapper source-scan test. Add
  `docs/evals/cli-evidence-review.md` with pinned inputs, exact commands and
  counts, parity fixture decision table, malformed/stale/untrusted/missing/red
  cases, one consumer example, real review-fixture and local
  packet/findings/verdict payload dogfooding, trust boundaries and limitations
  (no new schema/policy/review engine, no paid draw, no behavioral claim).

## Non-Goals

- New review/gate/evidence schema, policy engine, trust registry, signature
  scheme, state machine, stdin protocol, JSON wrapper or flag rewriting.
- Editing legacy scripts/flags/outputs/exits, `contracts/review`, skills,
  evals/gates, pdlc/review policy, CI/selftest/package scripts or historical
  evidence; paid/model/network operations; CLI2–CLI4 or registry/global
  install; tag.

## Acceptance Criteria

1. `docs/cli.md` records CLI1 status, the four wrapped legacy scripts with verified inputs/contracts/root/stdin-stdout semantics, trust boundaries, the assessment-vs-explicit-gate distinction, updated commands/help/consumer example and the post-CLI0 helper note, making no new schema/flag/trust claim.
2. `bin/peritia.mjs` dispatches the four review/evidence commands by static table/argv forwarding with no shell/flag rewriting/JSON wrapping, wrapper-owned model-free help for root/nouns/verbs, preserved stdio/exits/signals, wrapper exit 2 for unsupported nouns/verbs without starting a child, and legacy exit 2/stderr parity for forwarded unknown options; source still has no write/model/network/shell behavior and only the four existing imports.
3. `scripts/lib/cli.test.mjs` proves exact legacy parity across the real review fixtures, malformed/missing/unknown inputs, paths with spaces/outside repo, review-packet temp-git parity, check-eval-run temp-run parity, check-evidence temp-store parity, read-only target trees, help/version and source scan; all existing CLI0 tests remain green.
4. Evidence `docs/evals/cli-evidence-review.md` records exact commands/results, fixture decisions, consumer example, real fixture/local payload dogfooding and limitations; all listed gates pass with only declared files changed and no legacy/policy/schema/paid change or tag.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** preserve legacy commands' stdout/stderr/exit/signal behavior and verified file/JSON contracts without new schemas or flag rewriting, **MUST** keep the wrapper static/no-shell/read-only/model-free and distinguish read-only assessment from the explicit fail-closed review gate and caller-supplied trust. **MUST NOT** edit legacy scripts/fixtures/skills/evals/gates/pdlc/review policy, add trust/approval/merge behavior, invent stdin/JSON protocols, add dependencies or run paid draws. **SHOULD** cover malformed/stale/untrusted/missing/red fixtures, spaces/outside-repo paths, read-only target trees and a real consumer example/dogfooding.
- Entities: static noun+verb table, `review packet` collection, `review gate` explicit fail-closed ReviewGateDecision, `evidence run`/`evidence audit` read-only assessments, legacy parity, trust boundaries, scoped/receipt fixtures, consumer example.
- Approach: inventory/update docs first, then extend static dispatch/help, then parity/negative/read-only tests and evidence/dogfooding; run gates.
- Structure: `docs/cli.md`, `bin/peritia.mjs`, `scripts/lib/cli.test.mjs`, `docs/evals/cli-evidence-review.md`, this spec.
- Operations: inventory trust boundaries; implement dispatch/help; add tests incl real fixtures and malformed cases; dogfood CLI1 fixtures/local payload; write evidence; run gates.
- Norms: Node 24 ESM stdlib only, no ANSI/banner, Conventional Commits, deterministic fixed `--created-at`/`--id` in tests.
- Safeguards: **MUST NOT** change legacy scripts/fixtures/evals/skills/policy, fake JSON or hide legacy output, grant trust or claim assessment is authorization; no paid/network/model/shell/write in wrapper or tag.
- Tests: `node --test scripts/lib/cli.test.mjs`, full lib tests, validate-skills, eval check, spec-check, sensor parity.

## Results

Implemented 2026-12-17 with no new schema, review engine, policy, trust grant,
dependency, legacy script/fixture change, paid draw or tag. Updated
`docs/cli.md` to CLI1: four wrapped legacy scripts with verified file/JSON
contracts and no invented stdin/JSON protocol, static dispatch/help commands,
root/stdio semantics, trust boundaries (review packet legacy check descriptors,
review gate caller-supplied trusted producers/authorized exceptions, wrapper
adds no trust/approval/merge), explicit assessment-vs-gate distinction, consumer
examples and a post-CLI0 five-helper note. Extended `bin/peritia.mjs` with
static dispatch for `review packet`, `review gate`, `evidence run` and
`evidence audit` plus wrapper-owned model-free help; argv forwarded unchanged
without shell/flag rewriting/JSON wrapper with inherited stdio and preserved
exits/signals; imports remain `node:child_process`, `node:fs`, `node:path`,
`node:url`; source scan confirms no writes/model/network/shell. Extended
`scripts/lib/cli.test.mjs` with 5 CLI1 tests: exact legacy parity on all 13 real
review fixtures and text mode, malformed/missing/unknown-option exit-2 parity
and paths with spaces/outside repo, review-packet parity on a temp git repo
with fixed `--created-at`/`--id` and unchanged repo status, evidence run/audit
parity across clean/finding/unreadable runs and temp store, and local
packet/findings/verdict payload dogfooding; all 9 CLI0 tests remain green.
Added evidence `docs/evals/cli-evidence-review.md` with pinned inputs, exact
commands, fixture decision table, consumer examples and limitations.
Dogfooding exercised the wrapper against all real `contracts/review/fixtures`
and a real local packet/findings/verdict payload (`allow`). Gates in the
worktree: 14 CLI tests, 314 lib, 575 eval-lib, 46 controlled-language tests;
validate-skills clear; eval check 135/133/2/133 no findings; sensor parity 2/2;
spec-check ok (depends_on asymmetry warning only).
