---
spec: SPEC-0151
spec_sha: db916e40e64d1d7e030af17371ccf8a24b258cbeff5c6d9b0f4802323a252301
contract_sha: 6866c79e293bbc724c2e7e576b3a6ec8c9213906314021406a34bb84fd6c9d50
---

# Implementation Prompt: SPEC-0151 The local Peritia CLI exposes read-only spec and bootstrap inspection operations over existing scripts

## Source Spec

- docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md

## Requirements

- [required] A maintainer or agent can run the read-only spec, implementation, decision/domain and bootstrap inspection operations through `peritia` with the same outputs, exit codes, paths and read-only behavior as the legacy scripts, and can see in `docs/cli.md` which existing operations are wrapped, which authority/write operations remain deferred, and that assessments are data rather than authorization (source: SPEC-0151 User Outcome).
- [required] Scope F0: update `docs/cli.md` to CLI3 with the eight command mappings, verified legacy flags/args/stdout/stderr/exit/path semantics, cwd/git-root semantics for `spec check`, `--json`-only `bootstrap state` with legacy default text smoke excluded, plan-only behavior of `bootstrap rust --plan`, assessment-not-authority distinction, consumer examples and explicitly deferred apply/authority operations (source: SPEC-0151 Scope F0).
- [required] Scope F1: extend `bin/peritia.mjs` static dispatch/help for `spec check`, `spec contract`, `spec frontier`, `spec project`, `implementation contract`, `implementation receipt`, `bootstrap state` and `bootstrap rust`, forwarding argv unchanged with no shell/flag rewriting/JSON wrapper, inherited stdio, preserved exits/signals and wrapper-owned model-free help; `bootstrap state` requires `--json` at the wrapper (missing exits 2 without a child) and forwards `--json`/`--scope`/`dir` unchanged; unknown wrapper usage exits 2 without a child (source: SPEC-0151 Scope F1).
- [required] Scope F2: extend `scripts/lib/cli.test.mjs` with help/version, legacy parity across existing fixtures/temp fixtures, blocked/unknown/stale/invalid cases, path/read-only/source-scan coverage; add `docs/evals/cli-spec-bootstrap.md` with exact commands/results, fixture decisions, boundaries and deferred-scope limitations (source: SPEC-0151 Scope F2).
- [required] [OB-1] MUST expose only the eight existing read-only commands through static argv forwarding with exact legacy flags/stdout/stderr/exit/signal preservation and no shell/flag rewriting/JSON wrapper, limiting `bootstrap state` to the `--json` observation interface (wrapper requires `--json`, missing exits 2 without a child) and excluding legacy default text smoke mode (source: SPEC-0151 OB-1).
- [required] [OB-2] MUST NOT add write/apply/authority behavior, adapters for pure module-only helpers, schemas, aliases, policy/PDLC changes or model/network calls; keep the wrapper no-write/model/network/shell (source: SPEC-0151 OB-2).
- [suggested] [OB-3] SHOULD document assessment-vs-authority, `spec check` cwd/git-root semantics, bootstrap plan-only scope, deferred operations and dogfooding over existing fixtures (source: SPEC-0151 OB-3).
- [required] [OB-4] MUST NOT modify legacy scripts/fixtures/skills/evals/policy, add apply/write operations or authority, hide legacy errors/outputs, or call a model/network; preserve read-only target trees; no fake JSON/trust (source: SPEC-0151 OB-4).
- [required] Non-goals: do not add bootstrap `apply`, `bootstrap-plan`/`bootstrap-readiness`/`bootstrap-operational` adapters or any new CLI input/schema for them; do not add `adr-transaction --apply` or any write/approval/stale-plan authority operation; do not add a new PDLC, workflow engine, decision store, policy engine or automatic policy change; do not change legacy scripts, fixtures, skills, evals/gates, hooks/CI, package scripts or pdlc/review policy; do not expose legacy `harness-state` default text smoke execution (`just smoke`, `node --check`, `python3 -m py_compile`) through the wrapper; do not add new schemas, aliases, JSON wrappers, stdin protocols, trust/approval grants, paid/model/network calls, dependencies, registry/global install, new runtime, CLI4/profile commands or a tag (source: SPEC-0151 Non-Goals).

## Entities

- [required] CLI3 commands and legacy targets: `spec check` → `scripts/spec-check.mjs`; `spec contract` → `scripts/spec-contract.mjs`; `spec frontier` → `scripts/decision-frontier.mjs`; `spec project` → `scripts/domain-projection.mjs`; `implementation contract` → `scripts/implementation-contract.mjs`; `implementation receipt` → `scripts/implementation-receipt.mjs`; `bootstrap state --json` → `skills/bootstrap-project-harness/scripts/harness-state.mjs` (wrapper requires `--json`; legacy default text smoke mode not exposed); `bootstrap rust` → `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs` (source: SPEC-0151 Scope F0/F1).
- [required] Legacy contracts: `spec check` accepts `--spec`, `--base`, `--json` (exit 0/1/2); `spec contract` accepts `--spec`, `--json` (exit 0 valid projection including blocked/not-ready, exit 2 usage/read/malformed); `spec frontier` accepts `--frontier`, `--spec`, `--spec-id`, `--json` (exit 0/1/2); `spec project` accepts `--glossary` or `--domain`, `--consumer`, optional `--confirmed-by`/`--source`, `--json` (exit 0/1/2); `implementation contract` accepts `--spec`, `--prompt`, `--root`, `--json`, `--stamp` (exit 0/1/2; `--stamp` prints and never writes); `implementation receipt` accepts `--receipt`, `--context`, `--json` (exit 0/1/2); `bootstrap state` accepts `--json [--scope <relative-dir>] [dir]` only (wrapper requires `--json`, exit 0 readable/64 unreadable; legacy default text excluded); `bootstrap rust` accepts `[--json] [--plan] [--activity <activity>] [dir]` (exit 0/2/64; `--plan` is read-only) (source: SPEC-0151 Scope F0).
- [required] Path semantics: legacy `spec check` derives the repository root from the caller cwd (git) and `--base` reads that repo's diff; absolute paths can read a spec but invoking `spec check` outside a git repository preserves the legacy error rather than being silently reinterpreted; other scripts resolve paths from caller cwd as legacy; bootstrap script paths resolve relative to the checkout's `peritia` entry point (source: SPEC-0151 Scope F0).
- [required] Assessment data is not authority: spec contracts/readiness, receipt validation, frontier/domain projection and bootstrap state/Rust plans are read-only assessments/observations, never merge/execution approval, policy change or write authority; the wrapper adds no trust, writes, model or network (source: SPEC-0151 Scope F0).
- [required] Deferred scope: bootstrap `apply`; pure-module `bootstrap-plan`/`bootstrap-readiness`/`bootstrap-operational` adapters (no existing CLI entry point); `adr-transaction --apply`; approval/stale-plan authority operations. #88 remains open for a later slice only when an existing authority contract/CLI is exposed (source: SPEC-0151 Scope F0, Non-Goals).
- [required] Fixtures and reusable tests: existing fixtures `scripts/lib/fixtures/spec-contracts.json`, `implementation-contracts.json`, `implementation-receipts.json`, `decision-frontiers.json`, `domain-projections.json` and temp specs/Cargo repos/state directories exercise the parity cases; existing CLI0/CLI1 tests remain the wrapper pattern (source: SPEC-0151 Scope F2).

## Approach

- [suggested] Inventory verified legacy contracts/deferrals and update `docs/cli.md` first; then extend the static dispatch/help table and add fixture/temp-fixture parity tests before writing evidence (source: SPEC-0151 Flow).
- [suggested] Reuse the existing static dispatch/`forward` helper, help/version style and source-scan tests from CLI1; do not duplicate legacy helper logic, create a new framework or change any legacy script (source: SPEC-0151 Scope F1/F2).
- [suggested] Preserve legacy behavior on errors/blocked/unknown assessments rather than normalizing them; keep tests deterministic and temp-root based (source: SPEC-0151 Scope F0/F2).

## Structure

- [write] `docs/cli.md` (source: SPEC-0151 files)
- [write] `bin/peritia.mjs` (source: SPEC-0151 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0151 files)
- [write] `docs/evals/cli-spec-bootstrap.md` (source: SPEC-0151 files)
- [write] `docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md` (source: SPEC-0151 files)
- [read] `scripts/spec-check.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `scripts/spec-contract.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `scripts/decision-frontier.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `scripts/domain-projection.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `scripts/implementation-contract.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `scripts/implementation-receipt.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `skills/bootstrap-project-harness/scripts/harness-state.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs` (source: SPEC-0151 Scope F0/F1)
- [read] `scripts/lib/fixtures/spec-contracts.json` (source: SPEC-0151 Scope F2)
- [read] `scripts/lib/fixtures/implementation-contracts.json` (source: SPEC-0151 Scope F2)
- [read] `scripts/lib/fixtures/implementation-receipts.json` (source: SPEC-0151 Scope F2)
- [read] `scripts/lib/fixtures/decision-frontiers.json` (source: SPEC-0151 Scope F2)
- [read] `scripts/lib/fixtures/domain-projections.json` (source: SPEC-0151 Scope F2)
- [read] `docs/evals/cli-evidence-review.md` (source: SPEC-0151 Scope F2 CLI1 evidence pattern)

## Operations

- [required] Step 1 (test red): add failing CLI3 help/version, parity, blocked/unknown/stale/invalid, path, read-only and source-scan cases to `scripts/lib/cli.test.mjs`; run `node --test scripts/lib/cli.test.mjs` and see them fail because the new commands/help are not dispatched yet (source: SPEC-0151 Scope F2, AC-3).
- [required] Step 2: update `docs/cli.md` to CLI3 with all eight command mappings, verified legacy flags/args/stdout/stderr/exit/path semantics, `spec check` cwd/git-root semantics, `--json`-only `bootstrap state` with legacy default text smoke excluded, `bootstrap rust --plan` plan-only behavior, assessment-not-authority boundaries, consumer examples, migration map and explicitly deferred apply/authority operations (source: SPEC-0151 Scope F0, AC-1).
- [required] Step 3: extend `bin/peritia.mjs` static dispatch/help for the eight commands, forwarding argv unchanged to their legacy scripts with no shell/flag rewriting/JSON wrapper, inherited stdio, preserved exits/signals including 64, wrapper exit 2 for unknown nouns/verbs without a child, wrapper-owned model-free help and existing four Node stdlib imports only with no writes/model/network/shell; for `bootstrap state`, require `--json` at the wrapper (missing `--json` prints a wrapper diagnostic and exits 2 without a child) and forward `--json`/`--scope`/`dir` unchanged (source: SPEC-0151 Scope F1, AC-2).
- [required] Step 4: implement fixture/temp parity cases in `scripts/lib/cli.test.mjs`: clean/violation/missing-option `spec check` and legacy outside-git error; ready/blocked/malformed `spec contract`; unresolved-blocker `spec frontier` and accepted-only/domain `spec project`; valid/stale/unauthorized-exception `implementation contract` with `--stamp` no-write; valid/fabricated/missing-evidence `implementation receipt`; `bootstrap state` `--json` observation/`--scope`/exit-0-or-64 plus missing-`--json` wrapper exit 2 without a child (never invoke legacy default text); `bootstrap rust` default/`--json`/`--plan`/unreadable 64; paths with spaces/outside repo where supported, unchanged target trees, help/version and source scan; run `node --test scripts/lib/cli.test.mjs` until green (source: SPEC-0151 Scope F2, AC-3).
- [required] Step 5: add `docs/evals/cli-spec-bootstrap.md` with pinned inputs, exact commands/results/test counts, fixture decision tables, assessment-not-authority boundaries, consumer example and deferred-scope limitations (source: SPEC-0151 Scope F2, AC-4).
- [required] Step 6: run `node --test scripts/lib/cli.test.mjs`, `node --test scripts/lib/*.test.mjs`, `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md` and `node scripts/check-sensor-parity.mjs`; then update this spec's Results and `status: implemented` with observed evidence (source: SPEC-0151 tests, AC-4).

## Norms

- [suggested] Use Node 24 ESM stdlib only, no ANSI/banner, deterministic temp fixtures and exact fixture paths, Conventional Commits, English docs and no new dependency (source: SPEC-0151 Prompt Notes Norms).
- [suggested] Keep the one-test-per-acceptance-criterion/unit pyramid; integration-level tests are process-level CLI parity tests over existing fixtures/temp fixtures, no new helper unit logic (source: SPEC-0151 Scope F2).
- [suggested] Preserve exact legacy output/exit bytes including error diagnostics; do not normalize blocked/unknown readiness into wrapper JSON (source: SPEC-0151 Scope F0/F1).

## Safeguards

- [required] Do not modify legacy scripts/fixtures/skills/evals/policy, add apply/write operations or authority, hide legacy errors/outputs, or call a model/network; preserve read-only target trees; no fake JSON/trust (source: SPEC-0151 Non-Goals, Safeguards).
- [required] Do not add bootstrap `apply`, pure-module bootstrap adapters, `adr-transaction --apply`, new schemas/aliases/JSON wrappers/stdin protocols, PDLC/workflow engines, policy changes, dependencies, registry install or a tag; do not expose legacy `harness-state` default text smoke execution through the wrapper (source: SPEC-0151 Non-Goals).
- [required] Do not edit legacy scripts or duplicate helper logic/god functions; keep the wrapper's four existing imports and no-write/model/network/shell source guarantees; require `--json` for `bootstrap state` before dispatch (source: SPEC-0151 Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Inspect `docs/cli.md` for CLI3 status, eight command mappings/contracts, `spec check` cwd/git-root semantics, `--json`-only `bootstrap state` with legacy text smoke excluded, plan-only rust behavior, assessment-not-authority boundaries, consumer examples and deferred operations (source: SPEC-0151 AC-1).
- [required] [AC-2] Run `node --test scripts/lib/cli.test.mjs` help/parity/source-scan cases and inspect `bin/peritia.mjs` dispatch/help; confirm exit/signal/stdio parity including 64, missing-`--json` wrapper exit 2 without a child, and unchanged imports with no wrapper writes/model/network/shell (source: SPEC-0151 AC-2).
- [required] [AC-3] Run `node --test scripts/lib/cli.test.mjs` (new CLI3 cases red first, then green), `node --test scripts/lib/*.test.mjs` and `node --test skills/bootstrap-project-harness/scripts/*.test.mjs`; confirm all existing CLI0/CLI1 tests remain green and fixture/temp parity coverage including `--json`/`--scope`/exit-64 and missing-`--json` rejection (source: SPEC-0151 AC-3).
- [required] [AC-4] Run `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/check-sensor-parity.mjs` and `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0151-cli-spec-bootstrap-operations.md`; inspect `docs/evals/cli-spec-bootstrap.md` and confirm only declared files changed with no legacy/schema/policy/authority/paid/tag change (source: SPEC-0151 AC-4).

Done when every acceptance criterion passes, the listed gates are green with only declared files changed, and this spec's Results and status are updated.
