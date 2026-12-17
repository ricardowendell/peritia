---
spec: SPEC-0153
spec_sha: 72c2e4a3987308700a390d8a807a62794cb062838fc61c742ecabfded3d211ec
contract_sha: af090294b0eb4f0942414271c1e50694efe1c5a33a69b24781d96b3c5c92a98c
---

# Implementation Prompt: SPEC-0153 A bounded Node 24 TypeScript tooling probe dogfoods the migration protocol on tdd-signature

## Source Spec

- docs/specs/active/SPEC-0153-typescript-tooling-probe.md

## Requirements

- [required] [OB-1] MUST prove Node 24 native erasable TypeScript plus strict `tsc --noEmit` with pinned development tooling/lockfile and one behavior-preserving `tdd-signature` pilot behind the legacy wrapper, and record clean-checkout/installed-skill/rollback evidence (source: SPEC-0153 OB-1).
- [required] [OB-2] MUST NOT add runtime dependencies, a second runtime or bundler, migrate other `.mjs` files, change policies/gates/package identity or run paid/model draws (source: SPEC-0153 OB-2).
- [suggested] [OB-3] SHOULD evaluate Biome only for new TypeScript and record the exact baseline/rollback evidence (source: SPEC-0153 OB-3).
- [required] [OB-4] MUST NOT edit unrelated legacy scripts/skills/evals/gates/policy/historical records; no blanket conversion, second engine, paid/model/network action or hidden build step; keep the rollback path to `.mjs` (source: SPEC-0153 OB-4).
- [required] Scope F0: add minimal strict `tsconfig.json` for Node 24 ESM checkout execution (strict, `noEmit`, NodeNext module/resolution, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `erasableSyntaxOnly` or the exact pinned-TypeScript equivalent documented in evidence) and pin development dependencies plus lockfile (`typescript`, `@types/node` as needed) in `package.json`/`package-lock.json`; add no runtime dependency, second runtime, bundler or npm workspace; evaluate Biome for new TypeScript only against the probe and record the decision without formatting/enforcing it on legacy files; keep package identity (`agent-skills`, private, `1.0.0` per ADR-0001) and legacy scripts/selftest commands unchanged unless an equivalent typecheck command is added without breaking them (source: SPEC-0153 Scope F0).
- [required] Scope F1: port the pure functions of `scripts/lib/tdd-signature.mjs` to typed `src/capabilities/evidence/tdd-signature.ts` preserving behavior/exports (`SIGNATURE_VERSION`, `classifyPath`, `parseEvents`, `signature`) and dependency direction (no fs/network/process/clock); replace `scripts/lib/tdd-signature.mjs` with a thin legacy wrapper re-exporting the typed module so existing callers (`implementation-receipt`, `check-tdd-signature.mjs`, tests) keep working without path changes; prove Node 24 executes the native `.ts` module without a build step and `tsc --noEmit` fails on a documented deliberately invalid contract probe (temp fixture/command only); keep existing `scripts/lib/tdd-signature.test.mjs` behavior/assertions intact and verify old/new output and exit parity without migrating other `.mjs` files (source: SPEC-0153 Scope F1).
- [required] Scope F2: write `docs/evals/architecture-tooling.md` with exact commands/results for clean-checkout native TS execution, typecheck positive/negative probe, tsc/startup/test duration and dependency count versus the SPEC-0152 baseline, installed-skill/portability context, old/new wrapper parity, rollback/stop criteria and limitations; if Node 24 native TS/tooling/installed-context behavior is unsuitable, stop the pilot, record failure/rollback evidence, keep `.mjs` authoritative and report the blocker; no paid/model/network claim (source: SPEC-0153 Scope F2).
- [required] Non-goals: no blanket TypeScript conversion, moving other helpers, changing the `.mjs` evaluator or evidence engine, build/bundler/second runtime, npm workspace, generic kernel/framework or new schema; no editing legacy skill/eval/gate/policy files or historical evidence; no new runtime dependencies, package rename/version bump, registry publish, CI/pdlc policy enforcement, release tag, paid/model draw or Biome enforcement/formatting of existing code (source: SPEC-0153 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-4 with strict tooling/lockfile, behavior-preserving pilot/wrapper parity, positive/negative typecheck plus clean/installed context evidence, measurements/decision/rollback status and green listed gates with only declared files changed (source: SPEC-0153 Acceptance Criteria).

## Entities

- [required] Tooling: `tsconfig.json` strict NodeNext/ESM options, pinned devDependencies and `package-lock.json`, optional typecheck script, pinned TypeScript version and its `erasableSyntaxOnly` equivalent if needed, Biome evaluation decision (source: SPEC-0153 Scope F0).
- [required] Typed module and wrapper: `src/capabilities/evidence/tdd-signature.ts`, `scripts/lib/tdd-signature.mjs`, preserved exports `SIGNATURE_VERSION`, `classifyPath`, `parseEvents`, `signature`, existing callers/tests and parity of serialized output/exit codes (source: SPEC-0153 Scope F1).
- [required] Verification probes: Node 24 native `.ts` execution from clean checkout, `tsc --noEmit` positive pass and deliberate invalid-contract negative failure, installed-skill/portability context, tsc/startup/test duration and dependency count versus SPEC-0152 baseline (source: SPEC-0153 Scope F2).
- [required] Evidence and rollback: exact commands/results, migration-protocol observations, Biome decision, rollback/stop status and limitations in `docs/evals/architecture-tooling.md` (source: SPEC-0153 Scope F2).

## Approach

- [required] Confirm the SPEC-0152 direction/ADR-0007 and recorded baseline before editing; inspect the pinned tool versions and existing `tdd-signature` callers/tests first (source: SPEC-0152 Scope F1–F3, SPEC-0153 Prompt Notes Approach).
- [suggested] Add the minimal strict tooling and pinned devDependencies/lockfile, then write the typed module and replace the legacy file with a thin re-export wrapper; keep the test red/green evidence and exact old/new parity captures (source: SPEC-0153 Scope F0/F1, Prompt Notes Approach).
- [suggested] If Node 24 native TS or installed-skill behavior fails, stop and record the failure/rollback evidence rather than adding a build step or hiding the blocker (source: SPEC-0153 Scope F2).

## Structure

- [write] `package.json` (source: SPEC-0153 files)
- [write] `package-lock.json` (source: SPEC-0153 files)
- [write] `tsconfig.json` (source: SPEC-0153 files)
- [write] `scripts/lib/tdd-signature.mjs` (source: SPEC-0153 files)
- [write] `src/capabilities/evidence/tdd-signature.ts` (source: SPEC-0153 files)
- [write] `docs/evals/architecture-tooling.md` (source: SPEC-0153 files)
- [write] `docs/specs/active/SPEC-0153-typescript-tooling-probe.md` (source: SPEC-0153 files)
- [read] `scripts/lib/tdd-signature.test.mjs` (source: SPEC-0153 Scope F1 existing tests)
- [read] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0153 Scope F1 caller)
- [read] `scripts/check-tdd-signature.mjs` (source: SPEC-0153 Scope F1 caller)
- [read] `scripts/lib/fixtures/implementation-receipts.json` (source: SPEC-0153 Scope F1 parity fixtures)
- [read] `docs/decisions/ADR-0001-peritia-identity.md` (source: SPEC-0153 Scope F0 package identity)

## Operations

- [required] Step 1: inspect the SPEC-0152 baseline and current `tdd-signature`/receipt tests and callers; capture pre-change outputs/exit codes for parity (source: SPEC-0153 Scope F1/F2, AC-2/AC-3).
- [required] Step 2: add strict `tsconfig.json` and pinned development tooling/lockfile without runtime dependencies; confirm Node 24 executes native erasable TypeScript and `tsc --noEmit` passes on the typed module and fails on a documented deliberately invalid-contract probe (source: SPEC-0153 Scope F0/F1, AC-1/AC-3).
- [required] Step 3: implement `src/capabilities/evidence/tdd-signature.ts` preserving the pure exports/behavior and replace `scripts/lib/tdd-signature.mjs` with the thin legacy wrapper; keep `tdd-signature.test.mjs` assertions intact and run `node --test scripts/lib/tdd-signature.test.mjs` and `node --test scripts/lib/implementation-receipt.test.mjs`, `node scripts/check-tdd-signature.mjs --help` and parity checks until green (source: SPEC-0153 Scope F1, AC-2).
- [required] Step 4: write `docs/evals/architecture-tooling.md` with clean-checkout and installed-skill context, measurements versus the SPEC-0152 baseline (tsc/startup/test/dependencies), wrapper parity, Biome decision, migration-protocol observations, rollback/stop status and limitations (source: SPEC-0153 Scope F2, AC-3/AC-4).
- [required] Step 5: run `node --test scripts/lib/tdd-signature.test.mjs`, `node --test scripts/lib/implementation-receipt.test.mjs`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0153-typescript-tooling-probe.md` and `node scripts/check-sensor-parity.mjs`; update this spec's Results and `status: implemented` with observed evidence and only declared files changed (source: SPEC-0153 tests, AC-4).

## Norms

- [suggested] Use Node 24 ESM, no runtime dependencies, stdlib-only code, deterministic outputs, Conventional Commits, preserve legacy callers/evidence and package identity per ADR-0001 (source: SPEC-0153 Prompt Notes Norms).
- [suggested] Keep changes minimal and scoped to one pilot helper; document exact tool versions and commands in evidence; do not reformat or convert other `.mjs` files (source: SPEC-0153 Scope F0/F1, Norms).

## Safeguards

- [required] Do not edit unrelated legacy scripts/skills/evals/gates/policy/historical records; no runtime dependency, second runtime, bundler, build step, second evidence engine, schema or npm workspace (source: SPEC-0153 Safeguards, Non-Goals).
- [required] Do not migrate other `.mjs` files, change package identity (`agent-skills`, private, `1.0.0`), run paid/model draws, add CI/pdlc policy enforcement, or commit a temporary negative-probe fixture outside declared files (source: SPEC-0153 Safeguards, Non-Goals).
- [required] Do not hide failed Node 24 native TS/installed-context evidence; stop and keep `.mjs` authoritative with recorded rollback if unsuitable (source: SPEC-0153 Scope F2).

## Verification

- [required] [AC-1] Inspect `tsconfig.json` strict Node 24 ESM/erasable settings and `package.json`/`package-lock.json` pinned development tooling with no runtime dependencies, second runtime or bundler; run `tsc --noEmit` positive pass and the documented negative invalid-contract probe failure (source: SPEC-0153 AC-1).
- [required] [AC-2] Inspect `src/capabilities/evidence/tdd-signature.ts` and the thin `scripts/lib/tdd-signature.mjs` wrapper; run `node --test scripts/lib/tdd-signature.test.mjs` and `node --test scripts/lib/implementation-receipt.test.mjs` plus caller/old-new parity checks and confirm existing exports/behavior are preserved under Node 24 native execution (source: SPEC-0153 AC-2).
- [required] [AC-3] Reproduce the recorded clean-checkout and installed-skill context commands/results in `docs/evals/architecture-tooling.md`, including positive/negative typecheck, tsc/startup/test/dependency measurements versus the SPEC-0152 baseline, wrapper parity and rollback/stop status (source: SPEC-0153 AC-3).
- [required] [AC-4] Inspect `docs/evals/architecture-tooling.md` for measurements, Biome decision, protocol observations and limitations; run `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0153-typescript-tooling-probe.md`, `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills` and `node scripts/check-sensor-parity.mjs`, and confirm only declared files changed with no blanket conversion, second engine, policy/paid/tag change (source: SPEC-0153 AC-4).

Done when every acceptance criterion passes, the listed gates are green with only declared files changed, and this spec's Results and status are updated.
