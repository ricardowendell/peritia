---
id: SPEC-0156
title: Neutral Markdown and frontmatter parsing moves into the pure kernel behind a legacy wrapper
status: implemented
priority: high
task: TASK-177
milestone: V2.13.0
capabilities:
  - pipeline
  - evals
profile: feature
created_at: 2026-12-17
updated_at: 2026-12-17
source_docs:
  - backlog/tasks/task-177 - architecture-extract-neutral-Markdown-and-frontmatter-parsing-into-the-pure-kernel.md
  - https://github.com/ricardowendell/peritia/issues/91
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/specs/active/SPEC-0155-architecture-boundary-gate.md
  - docs/architecture.md
  - docs/evals/architecture-core.md
  - docs/milestones/V2.13.0.md
related_decisions:
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
depends_on:
  - SPEC-0155-architecture-boundary-gate
blocks: []
files:
  - src/kernel/contracts/markdown.ts
  - scripts/lib/evals/speccheck.mjs
  - scripts/lib/spec-contract.mjs
  - scripts/lib/implementation-contract.mjs
  - scripts/lib/implementation-receipt.mjs
  - scripts/lib/review-collector.mjs
  - scripts/lib/domain-projection.mjs
  - scripts/lib/kernel-contracts.test.mjs
  - .dependency-cruiser.mjs
  - docs/evals/architecture-kernel.md
  - docs/specs/active/SPEC-0156-kernel-markdown-parser-extraction.md
tests:
  - node --test scripts/lib/kernel-contracts.test.mjs
  - node --test scripts/lib/evals/speccheck.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npm ci --ignore-scripts --no-audit --no-fund
  - npm run typecheck
  - npm run boundaries
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/check-sensor-parity.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0156-kernel-markdown-parser-extraction.md
---

# SPEC-0156: Neutral Markdown and frontmatter parsing moves into the pure kernel behind a legacy wrapper

> **First kernel slice (V2.13.0, #91, ADR-0008; depends on SPEC-0155).**
> Moves the neutral parser primitives into strict pure TypeScript under
> `src/kernel/contracts/`, keeps `speccheck.mjs` as the legacy/lab path and
> switches five domain consumers, removing five boundary exceptions. No behavior
> change, other `.mjs` migration, evidence-contract/digest move, policy change,
> paid draw or tag.

## Purpose

`SPEC-0155` makes the architecture invariants executable and records the
existing debt, including five domain modules that import neutral
`parseFrontmatter`/`section`/`asListForCorpus` helpers from the eval-lab
`speccheck.mjs`. `ADR-0008` establishes the narrow pure kernel as the home for
such shared primitives. This slice dogfoods the kernel boundary with a small,
pure, behavior-preserving TypeScript extraction behind a legacy re-export and
reduces the gate baseline by five exceptions.

## Scope

- **F0 — pure typed kernel module (`src/kernel/contracts/markdown.ts`).**
  Move the exact behavior and named exports of `parseFrontmatter`, `section`
  and `asListForCorpus` (including `LIST_KEYS`/`stripQuotes` behavior, regexes,
  string coercion, trim and error message `"missing YAML frontmatter"`) from
  `scripts/lib/evals/speccheck.mjs` into strict Node 24 native TypeScript under
  the existing `tsconfig.json`. The module must be pure: no filesystem, process,
  git, network, OS, clock, randomness, model or policy/authority behavior, no
  imports outside `src/kernel/` (and no unnecessary built-ins), and no
  capability/eval-lab/skill imports. Export only the named public functions
  needed by consumers (types may be exported only as erased types if useful).
- **F1 — legacy wrapper and consumer switch (`scripts/lib/evals/speccheck.mjs`,
  five modules, `.dependency-cruiser.mjs`).** `speccheck.mjs` imports the three
  neutral primitives from the kernel and re-exports them so existing
  lab/spec-check tests and `scripts/spec-check.mjs` keep their path and
  behavior; `acceptanceCount`, `taskNumber`, `specRef`, `findSpec` and
  `checkSpec` stay there (using the kernel imports). Switch the five domain
  modules (`spec-contract`, `implementation-contract`, `implementation-receipt`,
  `review-collector`, `domain-projection`) to import only the neutral functions
  directly from `../../src/kernel/contracts/markdown.ts`; keep
  `implementation-receipt`'s existing `bootstrap-operational` debt edge
  unchanged. Update `.dependency-cruiser.mjs` to remove the five
  `speccheck.mjs` exceptions (leaving four explicit debt edges: two
  `eval-economics` lab edges, `review-enforcement-e3 -> evals/verdict` and
  `implementation-receipt -> bootstrap-operational`) and keep kernel/cycle/
  skill rules strict and the baseline green.
- **F2 — parity, purity and budget evidence (`scripts/lib/kernel-contracts.test.mjs`,
  `docs/evals/architecture-kernel.md`).** Add a focused `node:test` suite
  exercising `parseFrontmatter` (missing/CRLF/basic/lists/inline lists/quoted
  values/comments/empty values/error string), `section` (present/missing/
  multiple headings/trim) and `asListForCorpus` (array/string/empty/`[]`)
  directly against the kernel and through the `speccheck.mjs` re-export, plus a
  source-scan purity assertion for the kernel file (no forbidden imports/effects
  and no imports outside the kernel). Keep existing `speccheck` tests and all
  callers green. `docs/evals/architecture-kernel.md` records pinned inputs,
  exact commands/results, old/new parity across representative fixtures,
  `tsc --noEmit`/`npm run typecheck` positive and boundary-gate negative
  verification, clean-checkout native Node 24 execution, import-overhead
  measurement (≤50 ms median over the pre-change path) with `peritia
  --version`/`--help` medians within baseline host noise, gate exception
  reduction 9→4, full gates, rollback/stop status and limitations.

## Non-Goals

- Moving `evidence-contract.mjs`, canonical/digest helpers, `review-gate`,
  `spec-contract` or `tdd-signature.ts`; converting other `.mjs` files;
  changing public tests/CLI/skill behavior, exit codes or outputs; changing
  contracts/schemas or adding a second evidence engine.
- New runtime dependencies, second runtime/bundler/workspace, policy/CI/hook
  changes beyond updating `.dependency-cruiser.mjs` exceptions, custom
  analyzer/framework, product docs/PR #96, paid/model/network draws or a tag.

## Acceptance Criteria

1. `src/kernel/contracts/markdown.ts` is strict pure Node 24 native TypeScript
   exporting `parseFrontmatter`, `section` and `asListForCorpus` with exact old
   behavior, no ambient effects and no imports outside the kernel; `tsc
   --noEmit`/`npm run typecheck` passes.
2. `scripts/lib/evals/speccheck.mjs` re-exports the neutral primitives and keeps
   spec-specific logic; the five domain modules import the kernel directly;
   `.dependency-cruiser.mjs` removes those five exceptions leaving four
   explicit debt edges; existing `speccheck`/consumer tests and caller
   behavior/exits pass with old/new parity.
3. `scripts/lib/kernel-contracts.test.mjs` proves parser/section/list parity
   and kernel purity; `node --test scripts/lib/kernel-contracts.test.mjs`, the
   existing speccheck suite, `npm run boundaries` (clean baseline with kernel
   rules enforcing the new layer and 4 remaining exceptions), and typecheck
   pass.
4. `docs/evals/architecture-kernel.md` records old/new parity, clean-checkout/
   native Node 24 execution, tsc, import-overhead within the 50 ms median budget
   (and CLI startup noise), exception reduction 9→4, rollback/limitations and
   exact commands; only declared files change; all gates pass; no runtime
   dependency, blanket migration, policy change, paid draw or tag.

## Open Questions

None.

## Prompt Notes

- Requirements: **MUST** extract `parseFrontmatter`, `section` and
  `asListForCorpus` into strict pure `src/kernel/contracts/markdown.ts` with
  exact old behavior, keep `speccheck.mjs` re-exporting them, switch the five
  domain consumers to kernel imports and remove five gate exceptions (9→4).
  **MUST NOT** change public/consumer behavior or outputs, add filesystem/
  process/network/clock/model access or outward imports to the kernel, move
  other `.mjs`/evidence-contract/digest helpers, add runtime dependencies or
  change policy beyond the gate exceptions, run paid/model draws or create a
  tag. **SHOULD** add parity/purity tests and record old/new, clean-checkout,
  tsc, import-budget, gate and rollback evidence.
- Entities: `src/kernel/contracts/markdown.ts`; legacy
  `scripts/lib/evals/speccheck.mjs`; five consumers; `.dependency-cruiser.mjs`
  exceptions; `scripts/lib/kernel-contracts.test.mjs`; evidence
  `docs/evals/architecture-kernel.md`; budget ≤50 ms median.
- Approach: capture old module outputs/import timing; port exact behavior to
  TS; re-export and switch imports; update gate exceptions; add tests/evidence;
  run typecheck/boundaries/full gates/spec-check.
- Structure: `src/kernel/contracts/markdown.ts`,
  `scripts/lib/evals/speccheck.mjs`, `scripts/lib/spec-contract.mjs`,
  `scripts/lib/implementation-contract.mjs`,
  `scripts/lib/implementation-receipt.mjs`, `scripts/lib/review-collector.mjs`,
  `scripts/lib/domain-projection.mjs`, `scripts/lib/kernel-contracts.test.mjs`,
  `.dependency-cruiser.mjs`, `docs/evals/architecture-kernel.md`, this spec.
- Operations: capture baseline; implement kernel/wrapper/consumers; update
  exceptions; test parity/purity and negative gate; measure import/CLI timing
  and clean-checkout; write evidence; run gates; update spec Results.
- Norms: Node 24 ESM, strict TS, no runtime dependency, deterministic output,
  English docs, Conventional Commits; preserve legacy wrapper paths and debt
  notes.
- Safeguards: **MUST NOT** edit eval corpus/fixtures/skills/policy/historical
  evidence, other kernel/domain modules or package files; no custom
  analyzer/framework; no temporary files left; no paid/model/network/tag.
- Tests: `node --test scripts/lib/kernel-contracts.test.mjs`,
  `speccheck.test.mjs`, full lib/eval/bootstrap suites, `npm run typecheck`,
  `npm run boundaries`, validate-skills, eval check, sensor parity, spec-check.

## Results

Implemented 2026-12-17 on the V2.13.0 boundary-gate baseline without behavior
change, other `.mjs`/evidence-contract/digest migration, runtime dependency,
second runtime/bundler, policy change, paid/model/network draw or release tag.

- `src/kernel/contracts/markdown.ts` is strict pure Node 24 native TypeScript
  exporting `parseFrontmatter`, `section` and `asListForCorpus` with exact old
  behavior and zero imports/effects; `npm run typecheck` exits 0 and a
  temporary TS2322 probe failed then passed after removal. Pre-change vs
  post-change fixture outputs were byte-identical (2320 bytes, SHA-256
  `ed9731ae8f7de6417a46e0e46b2ce5e94e2f722fe6741fe761c4caa320476794`).
- `scripts/lib/evals/speccheck.mjs` imports and re-exports the three
  primitives and keeps `acceptanceCount`, `taskNumber`, `specRef`, `findSpec`,
  `checkSpec`; the five domain consumers import the kernel directly;
  `.dependency-cruiser.mjs` removes the five `debt-speccheck-*` exceptions
  (rules 14 -> 9) leaving four explicit debt edges with all kernel/cycle/skill
  rules strict. A temporary kernel effect probe failed with `kernel-purity`
  and `kernel-inward-only` (exit 2) and the clean baseline returned to 102
  modules, 304 dependencies, 0 violations.
- `scripts/lib/kernel-contracts.test.mjs` adds 8 tests for parser/section/list
  parity, re-export identity, edge cases and source-scan purity; the combined
  kernel + existing speccheck suite passes 34/34, full gates are green (18
  SKILL.md clear, eval check 135 cases/133 runnable/2 manual/133 fixtures, 575
  eval-lib, 327 lib including the 8 new tests, 90 bootstrap, sensor parity 2/2,
  evidence audit 6 docs/0 errors/0 warnings).
- `docs/evals/architecture-kernel.md` records pinned inputs, exact
  commands/results, old/new parity, clean-copy native Node 24 execution
  (34/34 tests, `npm ci` 51 packages in 500 ms then typecheck/boundaries
  pass), import overhead +24.0 ms median for the wrapper and +25.1 ms direct
  over the pre-change 48.8 ms median (within the ≤50 ms budget), CLI startup
  medians within baseline noise, 9 -> 4 exception reduction, rollback/stop
  status and limitations. Only declared files changed.
