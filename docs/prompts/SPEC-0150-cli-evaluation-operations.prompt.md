---
spec: SPEC-0150
spec_sha: f37d83086f396ebfb8890084c41e8b125c93295d1111458984c09b6e6152d099
contract_sha: cf5c81bc77d91b552fa589b94b8eecd7174611da51534423e5bfd3960caf8d40
---

# Implementation Prompt: SPEC-0150 The local Peritia CLI exposes eval run/compare/inspect and economics operations with explicit paid boundaries

## Source Spec

- docs/specs/active/SPEC-0150-cli-evaluation-operations.md

## Requirements

- [required] A maintainer or agent can invoke `peritia eval run|compare|inspect` and `peritia eval economics` and get the same stdout, stderr, exit status, signal behavior, artifacts and flag semantics as the legacy scripts, while `docs/cli.md` separates model-free operations from explicit paid/model operations and records the existing cost/unknown boundary without claiming new cost aggregation (source: SPEC-0150 User Outcome).
- [required] Scope F0: update `docs/cli.md` to CLI2 with the four command mappings, verified legacy flags/arguments/stdio/exit/root semantics, the paid-vs-model-free boundary, cost/unknown limitation, consumer examples and migration map (source: SPEC-0150 Scope F0).
- [required] Scope F1: extend `bin/peritia.mjs` static dispatch/help for `eval run`, `eval compare`, `eval inspect` and `eval economics`, forwarding argv unchanged with no shell/flag rewriting/JSON wrapper, inherited stdio, preserved exits/signals and wrapper-owned model-free help; unknown wrapper usage exits 2 without a child (source: SPEC-0150 Scope F1).
- [required] Scope F2: update `scripts/lib/cli.test.mjs` with parity, invalid-input, temp-`PATH` `opencode`-stub, path, read-only and source-scan coverage; add `docs/evals/cli-evaluation-operations.md` with exact commands/results, dogfooding and limitations; keep CLI0/CLI1 tests green (source: SPEC-0150 Scope F2).
- [required] [OB-1] MUST preserve legacy `eval run/compare/inspect` and `audit-eval-economics` flags, outputs, exits/signals, artifacts, identity and paid/model boundaries without new runner/economics logic, schemas, aliases or flag rewriting (source: SPEC-0150 OB-1).
- [required] [OB-2] MUST make model-free operations never trigger paid calls and keep paid operations explicit (source: SPEC-0150 OB-2).
- [required] [OB-3] MUST NOT add cost aggregation, change legacy scripts/store/economics/tests' target outputs beyond the declared CLI files, add dependencies, run paid draws or claim behavioral/efficiency improvements (source: SPEC-0150 OB-3).
- [suggested] [OB-4] SHOULD cover the four commands, paid boundaries, paths, read-only guarantees and a real consumer example in docs/tests/evidence (source: SPEC-0150 OB-4).
- [required] [OB-5] MUST NOT edit legacy `scripts/eval.mjs`, `scripts/lib/evals/*`, `scripts/audit-eval-economics.mjs`, `scripts/lib/eval-economics.mjs`, eval corpus/fixtures, stored runs, gates/policy or skills; wrapper grants no trust/approval/merge; no real model/network or paid budget use; tests use stub only; no raw transcript commit or fake cost inference (source: SPEC-0150 OB-5).
- [required] Non-goals: do not change `scripts/eval.mjs`, `scripts/lib/evals/*`, `scripts/audit-eval-economics.mjs`, `scripts/lib/eval-economics.mjs`, eval fixtures/corpus, stored runs/store schema, assertions/matchers, isolation, caching, scheduling, early stopping, resume or run artifact formats; do not add new eval commands/flags, cost aggregation, pricing, automatic model/network calls, a parallel evaluator or a new schema/wrapper protocol; do not run real paid/model draws in tests/CI/wrapper/evidence or claim behavioral, efficiency or cost improvements; do not edit skills/gates/hooks/policy or add CLI3/CLI4 commands, dependencies, registry/global install or a tag (source: SPEC-0150 Non-Goals).

## Entities

- [required] CLI2 commands: `peritia eval run [...]` and `peritia eval compare [...]` and `peritia eval inspect [...]` map to `scripts/eval.mjs`; `peritia eval economics [...]` maps to `scripts/audit-eval-economics.mjs` (source: SPEC-0150 Scope F0/F1).
- [required] Verification boundaries: `eval run` and `eval compare <skill> <n>` are explicit paid/model operations; `eval run --level smoke` is staging-only; `eval compare <run-dir-a> <run-dir-b>` is the model-free regression diff; `eval inspect` status/`--replay`/`--leaks` is model-free while `inspect --judge` is explicit model use; `eval economics` is a read-only model-free audit with missing store reported at exit 0 (source: SPEC-0150 Scope F0).
- [required] Legacy contracts: verified flags and stdout/stderr/exit/signal semantics in `scripts/eval.mjs` and `scripts/audit-eval-economics.mjs`; relative paths resolve from caller cwd; `--root` omission preserves legacy installed-root discovery; wrapper adds no shell, flag rewriting, JSON wrapper, trust, approval or merge authority (source: SPEC-0150 Scope F0/F1).
- [required] Cost/unknown boundary: legacy JSON artifacts record per-draw `execution.cost` and token data; legacy text scorecard shows clean tokens median and duration rather than a cost aggregate; economics aggregates recorded tokens/timing while phases and cache lookup telemetry remain `unknown`; CLI2 makes no cost aggregation or unknown-to-zero conversion (source: SPEC-0150 Scope F0, Non-Goals).
- [required] Test seam: a temporary-`PATH` `opencode` stub executable handles `auth list`/`models` as the legacy probe expects and emits controlled stream JSONL for a temp fixture; tests use an isolated temp `HOME`/root and never reach a real provider/network/model (source: SPEC-0150 Scope F2).
- [required] Parity artifacts: existing CLI0/CLI1 help/version/parity behavior in `scripts/lib/cli.test.mjs`, synthetic run directories/manifest+cases, and economics temp stores are the reference fixtures; no real stored run is required for CI (source: SPEC-0150 Scope F2).

## Approach

- [suggested] Read the existing CLI1 pattern and wrapper source first; update documentation before dispatch, then add model-free/paid-code-path tests, then record evidence from actual gate runs (source: SPEC-0150 Flow).
- [suggested] Reuse the existing static dispatch/`forward` helper, help/version style and source-scan tests in `bin/peritia.mjs`/`scripts/lib/cli.test.mjs`; do not split the wrapper into a new framework or duplicate eval runner logic (source: SPEC-0150 Scope F1/F2).
- [suggested] Keep changes limited to the declared files and preserve all legacy scripts/economics behavior; if a test exposes a legacy issue, record it as a limitation rather than modifying the legacy script in this slice (source: SPEC-0150 Non-Goals, Safeguards).

## Structure

- [write] `docs/cli.md` (source: SPEC-0150 files)
- [write] `bin/peritia.mjs` (source: SPEC-0150 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0150 files)
- [write] `docs/evals/cli-evaluation-operations.md` (source: SPEC-0150 files)
- [write] `docs/specs/active/SPEC-0150-cli-evaluation-operations.md` (source: SPEC-0150 files)
- [read] `scripts/eval.mjs` (source: SPEC-0150 Scope F0/F1)
- [read] `scripts/audit-eval-economics.mjs` (source: SPEC-0150 Scope F0/F1)
- [read] `scripts/lib/eval-economics.mjs` (source: SPEC-0150 Scope F0 cost/unknown boundary)
- [read] `scripts/lib/evals/result.mjs` (source: SPEC-0150 Scope F2 artifact/outcome semantics)
- [read] `scripts/lib/evals/report.mjs` (source: SPEC-0150 Scope F0/F2 scorecard and run artifacts)
- [read] `scripts/lib/evals/agent.mjs` (source: SPEC-0150 Scope F2 temp-PATH stub seam)
- [read] `scripts/lib/evals/execute.mjs` (source: SPEC-0150 Scope F2 paid-code path and artifact semantics)
- [read] `scripts/lib/evals/cli.test.mjs` (source: SPEC-0150 Scope F2 existing eval CLI test patterns)
- [read] `docs/evals/evaluation-economics.md` (source: SPEC-0150 Scope F0/F2 evidence context)

## Operations

- [required] Step 1 (test red): add failing CLI2 help/version, parity, invalid-input, path, read-only and source-scan cases plus temp-`PATH` `opencode`-stub paid-code-path cases in `scripts/lib/cli.test.mjs`; run `node --test scripts/lib/cli.test.mjs` and see the new cases fail because CLI2 dispatch/help is not implemented yet (source: SPEC-0150 Scope F2, AC-3).
- [required] Step 2: update `docs/cli.md` to CLI2 with the four command mappings, verified legacy flags/args/stdout/stderr/exit/signal and root/path semantics, explicit paid-vs-model-free boundary (`run`/`compare <skill> <n>`/`inspect --judge`; model-free `inspect`, run-dir `compare`, `economics`; `run --level smoke` staging-only), recorded cost/unknown limitation with no new cost-reporting claim, consumer examples and migration map (source: SPEC-0150 Scope F0, AC-1).
- [required] Step 3: extend `bin/peritia.mjs` static dispatch/help for `eval run`, `eval compare`, `eval inspect` and `eval economics`; map the first three to `scripts/eval.mjs` and economics to `scripts/audit-eval-economics.mjs`, forward argv unchanged without shell/flag rewriting/JSON wrapper, inherit stdio, preserve exits/signals, keep unsupported wrapper usage at exit 2 without a child, and keep imports limited to the four existing Node stdlib modules with no writes/model/network/shell (source: SPEC-0150 Scope F1, AC-2).
- [required] Step 4: complete the test harness using a temporary-directory `opencode` stub on `PATH` (answer `auth list`/`models`, emit controlled JSONL) and isolated temp `HOME`/skill root; assert exact legacy parity for `inspect` status/`--json`/`--replay`/`--leaks`, run-directory `compare`, economics stores, paid-code paths (`run`, `compare <skill> <n>`, resume/reuse cache and replay) and invalid-input/path/read-only/source-scan cases; run `node --test scripts/lib/cli.test.mjs` until green (source: SPEC-0150 Scope F2, AC-3).
- [required] Step 5: add `docs/evals/cli-evaluation-operations.md` with pinned inputs, exact commands/results/test counts, parity and stub-test scope, consumer dogfooding and limitations (no new cost aggregation/schema/runner/economics/policy, no paid draw or behavioral/efficiency claim) (source: SPEC-0150 Scope F2, AC-4).
- [required] Step 6: run `node --test scripts/lib/cli.test.mjs`, `node --test scripts/lib/*.test.mjs`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0150-cli-evaluation-operations.md` and `node scripts/check-sensor-parity.mjs`; then update this spec's Results and `status: implemented` with observed evidence (source: SPEC-0150 tests, AC-4).

## Norms

- [suggested] Use Node 24 ESM stdlib only, no ANSI or banner in wrapper output, deterministic temp fixtures and fixed temp `HOME`/`PATH`, Conventional Commits, English docs and no new dependency (source: SPEC-0150 Prompt Notes Norms).
- [suggested] Keep the one-test-per-acceptance-criterion/unit pyramid; integration-level tests here are process-level CLI parity tests with the legacy script and temp stub, not new runner unit tests (source: SPEC-0150 Scope F2).
- [suggested] Preserve exact legacy stdout/stderr bytes and exit codes; do not reformat or filter child output; do not create a new wrapper protocol or JSON envelope (source: SPEC-0150 Scope F1/F2).

## Safeguards

- [required] Do not edit `scripts/eval.mjs`, `scripts/lib/evals/*`, `scripts/audit-eval-economics.mjs`, `scripts/lib/eval-economics.mjs`, eval corpus/fixtures, stored runs, gates/policy or skills; wrapper grants no trust/approval/merge authority (source: SPEC-0150 Non-Goals, Safeguards).
- [required] Do not add cost aggregation, pricing, unknown-to-zero conversion, new eval flags/commands, schemas, aliases, dependencies, a parallel evaluator or model/network/shell behavior in the wrapper (source: SPEC-0150 Non-Goals).
- [required] Do not run real model/network/paid draws in tests or evidence; use the temp stub only; do not commit raw transcripts; do not claim behavioral, efficiency or cost improvements (source: SPEC-0150 Non-Goals, Safeguards).
- [required] Do not duplicate spawn/forward logic or create god functions; mirror the existing CLI1 static dispatch/help structure and keep source scans proving no writes/model/network/shell and unchanged imports (source: SPEC-0150 Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Inspect `docs/cli.md` for CLI2 status, four command mappings, verified legacy flags/stdio/exit/root semantics, paid-vs-model-free boundary, recorded cost/unknown limitation, consumer example and migration map (source: SPEC-0150 AC-1).
- [required] [AC-2] Run `node --test scripts/lib/cli.test.mjs` help/parity/source-scan cases and inspect `bin/peritia.mjs` dispatch/help; confirm exit/signal/stdio parity and existing four imports only (source: SPEC-0150 AC-2).
- [required] [AC-3] Run `node --test scripts/lib/cli.test.mjs` (new CLI2 cases red first, then green) and `node --test scripts/lib/*.test.mjs`; confirm existing CLI0/CLI1 tests remain green and the temp stub/read-only/path/no-real-model coverage (source: SPEC-0150 AC-3).
- [required] [AC-4] Run `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/check-sensor-parity.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0150-cli-evaluation-operations.md`; inspect `docs/evals/cli-evaluation-operations.md` and confirm only declared files changed with no legacy/economics/schema/policy/paid/tag change (source: SPEC-0150 AC-4).

Done when every acceptance criterion passes, the listed gates are green with only declared files changed, and this spec's Results and status are updated.
