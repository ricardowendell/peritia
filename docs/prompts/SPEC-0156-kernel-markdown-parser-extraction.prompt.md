---
spec: SPEC-0156
spec_sha: dc30e992f02b9bd1dcb7ac5342ef24b538e287852e72aae7d71ee4e6b8e99c78
contract_sha: 8eff5c2a2d8d984e7e2045e68ceded003a28bcf4a9da1cb04b46ce333504e9f6
---

# Implementation Prompt: SPEC-0156 Neutral Markdown and frontmatter parsing moves into the pure kernel behind a legacy wrapper

## Source Spec

- docs/specs/active/SPEC-0156-kernel-markdown-parser-extraction.md

## Requirements

- [required] [OB-1] MUST extract `parseFrontmatter`, `section` and `asListForCorpus` into strict pure `src/kernel/contracts/markdown.ts` with exact old behavior, keep `speccheck.mjs` re-exporting them, switch the five domain consumers to kernel imports and remove five gate exceptions (9→4) (source: SPEC-0156 OB-1).
- [required] [OB-2] MUST NOT change public/consumer behavior or outputs, add filesystem/process/network/clock/model access or outward imports to the kernel, move other `.mjs`/evidence-contract/digest helpers, add runtime dependencies or change policy beyond the gate exceptions, run paid/model draws or create a tag (source: SPEC-0156 OB-2).
- [suggested] [OB-3] SHOULD add parity/purity tests and record old/new, clean-checkout, tsc, import-budget, gate and rollback evidence (source: SPEC-0156 OB-3).
- [required] [OB-4] MUST NOT edit eval corpus/fixtures/skills/policy/historical evidence, other kernel/domain modules or package files; no custom analyzer/framework; no temporary files left; no paid/model/network/tag (source: SPEC-0156 OB-4).
- [required] Scope F0: move exact behavior and named exports of `parseFrontmatter`, `section`, `asListForCorpus` (including `LIST_KEYS`/`stripQuotes`, regexes, string coercion, trim and `"missing YAML frontmatter"` error) from `scripts/lib/evals/speccheck.mjs` into strict Node 24 native TypeScript `src/kernel/contracts/markdown.ts`; keep it pure (no fs/process/git/network/OS/clock/randomness/model/policy/authority, no imports outside `src/kernel/`, no unnecessary built-ins); export only needed named functions (optional erased types) (source: SPEC-0156 Scope F0).
- [required] Scope F1: `scripts/lib/evals/speccheck.mjs` imports the three neutral primitives from the kernel and re-exports them; keeps `acceptanceCount`, `taskNumber`, `specRef`, `findSpec`, `checkSpec` there using kernel imports; switch five domain modules (`spec-contract`, `implementation-contract`, `implementation-receipt`, `review-collector`, `domain-projection`) to import only neutral functions directly from `../../src/kernel/contracts/markdown.ts`; keep `implementation-receipt`'s `bootstrap-operational` debt edge unchanged; update `.dependency-cruiser.mjs` to remove the five `speccheck.mjs` exceptions leaving four explicit debt edges and keep kernel/cycle/skill rules strict/baseline green (source: SPEC-0156 Scope F1).
- [required] Scope F2: add `scripts/lib/kernel-contracts.test.mjs` with parity/edge-case tests for parseFrontmatter/section/asListForCorpus directly and through the wrapper plus a kernel source-scan purity assertion; keep `speccheck.test.mjs` and all callers green; write `docs/evals/architecture-kernel.md` with pinned inputs, exact commands/results, old/new parity, `tsc`/`npm run typecheck` positive and boundary-gate negative verification, clean-checkout native Node 24 execution, import-overhead ≤50 ms median over pre-change path, `peritia --version`/`--help` medians within baseline noise, exception reduction 9→4, full gates, rollback/stop status and limitations (source: SPEC-0156 Scope F2).
- [required] Non-goals: do not move `evidence-contract.mjs`, canonical/digest helpers, `review-gate`, `spec-contract` or `tdd-signature.ts`; do not convert other `.mjs` files or change public/consumer behavior, exits, outputs, contracts/schemas or add a second evidence engine; no new runtime deps/second runtime/bundler/workspace, policy/CI/hook change beyond exception updates, custom analyzer/framework, product docs/PR #96, paid/model/network draws or tag (source: SPEC-0156 Non-Goals).
- [required] Acceptance criteria: satisfy AC-1 through AC-4 with pure typed module/wrapper/consumers and four remaining exceptions, parity/purity/typecheck/gate/evidence, budget and gates green with only declared files changed (source: SPEC-0156 Acceptance Criteria).

## Entities

- [required] Kernel module `src/kernel/contracts/markdown.ts` exporting `parseFrontmatter`, `section`, `asListForCorpus` with exact legacy behavior; legacy `scripts/lib/evals/speccheck.mjs` re-exporting neutral functions and keeping spec-specific API (source: SPEC-0156 Scope F0/F1).
- [required] Five consumers `scripts/lib/spec-contract.mjs`, `implementation-contract.mjs`, `implementation-receipt.mjs`, `review-collector.mjs`, `domain-projection.mjs`; `.dependency-cruiser.mjs` exception list 9→4 (remaining eval-economics x2, review-enforcement-e3→verdict, implementation-receipt→bootstrap-operational) (source: SPEC-0156 Scope F1).
- [required] Tests `scripts/lib/kernel-contracts.test.mjs`; evidence `docs/evals/architecture-kernel.md`; pin headers; typecheck/boundary gate; import-budget ≤50 ms median (source: SPEC-0156 Scope F2).

## Approach

- [suggested] Capture old outputs and import timing before editing; port exact code/behavior to typed TS; keep wrapper re-export and switch imports; update exceptions; then test/measure/document (source: SPEC-0156 Prompt Notes Approach).
- [suggested] Compare old/new across representative parser/section/list fixtures and source-scan kernel purity; run `npm ci`, `npm run typecheck`, `npm run boundaries`, focused/full tests and clean-checkout native Node execution (source: SPEC-0156 Scope F2).

## Structure

- [write] `src/kernel/contracts/markdown.ts` (source: SPEC-0156 files)
- [write] `scripts/lib/evals/speccheck.mjs` (source: SPEC-0156 files)
- [write] `scripts/lib/spec-contract.mjs` (source: SPEC-0156 files)
- [write] `scripts/lib/implementation-contract.mjs` (source: SPEC-0156 files)
- [write] `scripts/lib/implementation-receipt.mjs` (source: SPEC-0156 files)
- [write] `scripts/lib/review-collector.mjs` (source: SPEC-0156 files)
- [write] `scripts/lib/domain-projection.mjs` (source: SPEC-0156 files)
- [write] `scripts/lib/kernel-contracts.test.mjs` (source: SPEC-0156 files)
- [write] `.dependency-cruiser.mjs` (source: SPEC-0156 files)
- [write] `docs/evals/architecture-kernel.md` (source: SPEC-0156 files)
- [write] `docs/specs/active/SPEC-0156-kernel-markdown-parser-extraction.md` (source: SPEC-0156 files)
- [read] `scripts/lib/evals/speccheck.mjs` (source: SPEC-0156 Scope F0/F1)
- [read] `scripts/lib/evals/speccheck.test.mjs` (source: SPEC-0156 Scope F2)
- [read] `scripts/spec-check.mjs` (source: SPEC-0156 Scope F1 caller)
- [read] `tsconfig.json` (source: SPEC-0156 Scope F0 typecheck)
- [read] `docs/decisions/ADR-0008-narrow-pure-kernel.md` (source: SPEC-0156 kernel rules)
- [read] `docs/architecture.md` (source: SPEC-0156 architecture rules)
- [read] `docs/evals/architecture-core.md` (source: SPEC-0156 baseline)

## Operations

- [required] Step 1: capture old module behavior/outputs and baseline import timing; implement `src/kernel/contracts/markdown.ts` preserving exact behavior/edges, and confirm `npm run typecheck` passes (source: SPEC-0156 Scope F0, AC-1).
- [required] Step 2: replace `speccheck.mjs` neutral definitions with imports/re-exports while keeping spec-specific functions; switch the five domain consumers to direct kernel imports; update `.dependency-cruiser.mjs` to remove five exceptions leaving four; run `npm run boundaries` and existing speccheck/consumer tests (source: SPEC-0156 Scope F1, AC-2).
- [required] Step 3: add `scripts/lib/kernel-contracts.test.mjs` with parity/edge cases and kernel purity source-scan; run `node --test scripts/lib/kernel-contracts.test.mjs`, `node --test scripts/lib/evals/speccheck.test.mjs`, `node --test scripts/lib/*.test.mjs`, `npm run typecheck` and `npm run boundaries` until green (source: SPEC-0156 Scope F2, AC-3).
- [required] Step 4: run clean-checkout/native Node execution, old/new parity, import-overhead and CLI startup measurements; write `docs/evals/architecture-kernel.md` with exact commands/results, 9→4 exceptions, tsc/gate evidence, clean checkout, budget, rollback and limitations (source: SPEC-0156 Scope F2, AC-4).
- [required] Step 5: run `node scripts/validate-skills.mjs --root skills`, `node scripts/eval.mjs check --root skills`, `node scripts/check-sensor-parity.mjs`, full tests, `node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0156-kernel-markdown-parser-extraction.md`; update Results/status with observed evidence (source: SPEC-0156 tests, AC-4).

## Norms

- [suggested] Node 24 ESM, strict TS, no runtime dependency, deterministic output, English docs, Conventional Commits; preserve wrapper paths/behavior and debt notes (source: SPEC-0156 Prompt Notes Norms).

## Safeguards

- [required] Do not edit eval corpus/fixtures/skills/policy/historical evidence, other kernel/domain modules or package files; no custom analyzer/framework; no temporary files left; no paid/model/network/tag (source: SPEC-0156 Safeguards, Non-Goals).
- [required] Do not add fs/process/network/clock/model access or outward imports to the kernel; do not move other `.mjs`, evidence-contract/digest helpers or `tdd-signature`; do not add runtime dependencies or change policy beyond gate exceptions (source: SPEC-0156 Safeguards, Non-Goals).

## Verification

- [required] [AC-1] Inspect `src/kernel/contracts/markdown.ts` for strict pure TS exact behavior/exports with no ambient effects or outward imports; run `npm run typecheck` and inspect `tsconfig.json` coverage (source: SPEC-0156 AC-1).
- [required] [AC-2] Inspect `speccheck.mjs` re-exports/spec-specific functions, five consumer kernel imports, and `.dependency-cruiser.mjs` four remaining exceptions with kernel/cycle/skill rules strict; run `npm run boundaries` and existing tests/parity checks (source: SPEC-0156 AC-2).
- [required] [AC-3] Run `node --test scripts/lib/kernel-contracts.test.mjs` and `speccheck.test.mjs` plus full lib tests; confirm parity/purity assertions and clean baseline pass with kernel rules active (source: SPEC-0156 AC-3).
- [required] [AC-4] Reproduce/check `docs/evals/architecture-kernel.md` old/new parity, clean-checkout/native Node execution, tsc, import-overhead ≤50 ms median, CLI startup noise, 9→4 exception reduction, rollback/limitations; run validate-skills, eval check, sensor parity, spec-check and full tests; confirm only declared files changed with no runtime dependency/blanket migration/policy/paid/tag change (source: SPEC-0156 AC-4).

Done when every acceptance criterion passes, the listed gates are green with only declared files changed, and this spec's Results and status are updated.
