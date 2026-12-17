---
id: SPEC-0125
title: JS, typed JS and bounded Rust readiness evaluators are compared on shared fixtures
status: implemented
priority: P1
task: TASK-150
milestone: V2.0.0
capabilities:
  - languages
  - evidence
  - evals
created_at: 2026-12-15
updated_at: 2026-12-15
source_docs:
  - backlog/tasks/task-150 - languages-compare-JS-TS-and-bounded-Rust-readiness-evaluators-on-shared-JSON-contracts.md
  - https://github.com/ricardowendell/peritia/issues/56
  - docs/strategy/v2/reconciliation.md
  - docs/strategy/v2/capability-implementation-languages.md
  - docs/milestones/V2.0.0.md
  - docs/glossary.md
  - docs/decisions/ADR-0002-shared-evidence-kernel.md
related_decisions: []
depends_on:
  - SPEC-0121-shared-evidence-contract
blocks: []
files:
  - docs/analysis/language-readiness/baseline.mjs
  - docs/analysis/language-readiness/candidate.ts
  - docs/analysis/language-readiness/fixtures/deny-failed-predicate.json
  - docs/analysis/language-readiness/fixtures/duplicate-predicate.json
  - docs/analysis/language-readiness/fixtures/invalid-digest.json
  - docs/analysis/language-readiness/fixtures/malformed-missing-producer.json
  - docs/analysis/language-readiness/fixtures/missing-required.json
  - docs/analysis/language-readiness/fixtures/not-applicable-required.json
  - docs/analysis/language-readiness/fixtures/ordering-invariance.json
  - docs/analysis/language-readiness/fixtures/requires-approval.json
  - docs/analysis/language-readiness/fixtures/stale-subject.json
  - docs/analysis/language-readiness/fixtures/unknown-required.json
  - docs/analysis/language-readiness/fixtures/unsupported-version.json
  - docs/analysis/language-readiness/fixtures/untrusted-producer.json
  - docs/analysis/language-readiness/fixtures/valid-ready.json
  - docs/analysis/language-readiness/manifest.json
  - docs/analysis/language-readiness/run-conformance.mjs
  - docs/analysis/language-readiness/rust-assessor/Cargo.lock
  - docs/analysis/language-readiness/rust-assessor/Cargo.toml
  - docs/analysis/language-readiness/rust-assessor/src/main.rs
  - docs/evals/implementation-languages.md
  - docs/specs/active/SPEC-0125-typed-readiness-evaluator-spike.md
tests:
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0125-typed-readiness-evaluator-spike.md
  - node docs/analysis/language-readiness/run-conformance.mjs
  - node --test scripts/lib/decision-contract.test.mjs
  - node scripts/eval.mjs check --root skills
---

# SPEC-0125: JS, typed JS and bounded Rust readiness evaluators are compared on shared fixtures

> **Bounded comparative spike, groomed 2026-12-15 for `V2.0.0` (issue #56,
> portfolio M0).** Depends on SPEC-0121 for the shared evidence/readiness
> contract; keeps `.mjs` and adds no required runtime.

## Purpose

Issue #56 asks whether a typed implementation (strict TypeScript/JS or a small
pure Rust assessor) justifies its distribution cost for a portable execution
protocol and readiness evaluator. The existing repository already has working
`.mjs` helpers (`skills/bootstrap-project-harness/scripts/harness-state.mjs`,
JSON stdout/stderr contracts and parity tests). This spike compares candidates
on identical frozen JSON inputs before any migration or runtime decision.

## User Outcome

A reader can inspect one shared fixture set and a comparative report showing
implementation effort, startup latency, packaging/distribution friction,
invalid-state and conformance results, plus an explicit keep/replace/defer
decision and stop criteria. No runtime is installed, no production helper is
rewritten, and no claim is made beyond the measured fixtures.

## Scope

- **F0 — shared conformance fixtures.** Under `docs/analysis/language-readiness/`
  freeze JSON fixtures and expected results covering: valid ready assessment;
  required evidence missing/unknown never ready; malformed input; contradictory
  policy/observation; stale subject/digest; invalid digest/reference; duplicate
  ids; unsupported contract version; ordering invariance where order is not
  semantic. Include a small machine-readable manifest with input/output digests.
  The input contract is the SPEC-0121 evidence/readiness vocabulary; no new
  protocol is invented for the spike.
- **F1 — baseline and bounded candidates.** Use the pure JS evidence/readiness
  evaluator/gate from SPEC-0121 (`scripts/lib/evidence-contract.mjs`) as the JS
  baseline on the shared JSON fixtures; `harness-state.mjs` remains domain
  context only, not a lossy adapter target. Do not modify existing helpers. Add
  both a strict TypeScript candidate and a real bounded pure Rust candidate
  under `docs/analysis/language-readiness/` with their own manifests/entry
  points. The Rust candidate must run offline, add no repo dependency, lockfile
  requirement or network fetch (a tiny stdlib-only parser for the fixture JSON
  shape is acceptable). When a candidate toolchain is absent on a host, record
  that candidate as `unknown`/unavailable rather than faking a result; publish
  a comparative decision only from runs where all three candidates were
  measured. No production script, skill or `package.json` changes.
- **F2 — conformance runner and measurements.** Add a Node runner
  `docs/analysis/language-readiness/run-conformance.mjs` that executes the
  baseline and both candidates against all fixtures offline, validates
  schema/exit/diagnostic/timeout semantics and invalid-state rejection, and
  records deterministic conformance results and startup timing over repeated
  runs (median/p95 where supported; mark unavailable `unknown`). For the Rust
  candidate, build/run commands are recorded; if cargo is unavailable or build
  fails, report unavailable/failure explicitly and do not count it as conformance.
  It must never modify fixtures or call a network/model.
- **F3 — comparative report.** Write `docs/evals/implementation-languages.md`
  with fixture hashes, conformance matrix across JS/TypeScript/Rust,
  invalid-state results, measured startup/effort/packaging friction, unknowns,
  limitations and an explicit keep/replace/defer decision with stop criteria
  (or explicit inconclusive/unmeasured if any candidate was unavailable). Adopt
  strict TypeScript or Rust only if measured benefit justifies cost; retaining
  `.mjs` is a valid outcome. Include exact commands, versions and number of
  runs; no statistical overclaim from small samples.

**Blast radius.** New spike artifacts under `docs/analysis/language-readiness/`
and one report. No edit to existing `.mjs` helpers, `harness-state.mjs`, skills,
`eval.mjs`, `package.json`, lockfiles, policy or stored runs.

## Non-Goals

- Wholesale rewrite, runtime migration, package distribution or mandatory
  NSDH/PDLC dependency.
- Installing toolchains, fetching crates/npm packages or adding new runtime
  dependencies to the repository.
- A production CLI boundary or adopting the candidate by default.
- Editing frozen eval harness or adding paid/behavioral model evaluations.

## Flow

1. Read SPEC-0121 pure JS evaluator/gate and existing `.mjs` context.
2. Freeze shared JSON fixtures and expected outcomes.
3. Implement/run JS baseline, strict TypeScript candidate and bounded Rust
   candidate offline; record toolchain availability honestly.
4. Measure conformance, invalid states, determinism, startup and packaging
   effort; record unavailable toolchains as unknown.
5. Publish the report with keep/replace/defer or inconclusive decision and stop
   criteria; leave existing helpers untouched.
6. Run named tests/checks.

## Acceptance Criteria

1. Shared frozen fixtures cover valid, required-unknown, malformed,
   contradictory, stale, invalid-digest, duplicate-id, unsupported-version and
   ordering-invariance cases with expected results and digests.
2. JS baseline (SPEC-0121 pure evaluator/gate), strict TypeScript candidate and
   real bounded Rust candidate are exercised on identical fixtures; invalid
   states are rejected, unknown never yields ready, determinism/order invariance
   are checked, and unavailable toolchains/build failures are reported `unknown`/
   unavailable, not fabricated.
3. Report records conformance matrix, startup measurements with run count and
   median/p95 where supported, implementation effort, packaging/distribution
   friction, maintenance notes, unknowns and an explicit keep/replace/defer or
   inconclusive decision with stop criteria; a comparative decision is published
   only from runs where all three candidates were measured.
4. Runner is offline, deterministic, read-only and model-free; no fixture or
   stored run is mutated; Rust candidate adds no dependencies.
5. No change to existing `.mjs` helpers, skills, `eval.mjs`, `package.json`,
   lockfiles or policy; named tests and `eval.mjs check` pass; no new runtime is
   installed or required.

## Open Questions

- **Which existing surface is the exact baseline?** The pure JS evaluator/gate
  from SPEC-0121 (`scripts/lib/evidence-contract.mjs`); `harness-state.mjs` is
  domain context only.
- **Which candidates are in scope for one bounded spike?** All three: JS
  baseline, strict TypeScript candidate and bounded pure Rust candidate (offline,
  stdlib-only fixture parser acceptable). No production adoption.
- **What stops the spike?** Stop after conformance matrix + report; no runtime
  adoption, packaging or migration unless a later spec is authorized by the
  report evidence.

## Prompt Notes

- Requirements: shared JSON fixtures on SPEC-0121 contract, JS baseline + strict
  TypeScript + bounded Rust comparison, read-only/offline/model-free, honest
  unknowns, keep/replace/defer decision, no rewrite.
- Entities: fixture manifest, baseline, TypeScript candidate, Rust candidate,
  conformance runner, measurements, decision/stop criteria.
- Approach: baseline from SPEC-0121 → freeze fixtures → implement/run three
  candidates offline → measure → report; keep spike artifacts under
  `docs/analysis/language-readiness/`.
- Norms: stdlib-only for committed runner and Rust candidate; deterministic
  sorted output; English; no invented measurements; pin runtime versions when
  reporting.
- Safeguards: do not edit existing helpers/skills/eval/package/lockfiles; do not
  install toolchains or fetch dependencies; no network/model calls; unknown is
  not success; comparative decision only with all three measured.
- Tests: `node docs/analysis/language-readiness/run-conformance.mjs`,
  `spec-check`, existing decision tests (unchanged), `eval.mjs check`.
