---
spec: SPEC-0192
spec_sha: e50da2eade6761f8cddda17aaad9cfc4f025166075a01b3b0916d21ada7749bf
contract_sha: 2bcc3bc4f4209584800a4c85aad685d66ed7b5d68dcb3b5986f4028502c23919
---

# Implementation Prompt: SPEC-0192 TypeScript migration rules and boundary/type-ratchet baseline

## Source Spec

- docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md

## Requirements

- [required] [OB-1] The implementation MUST create `docs/analysis/architecture/typescript-migration-rules.md` with a reproducible model-free inventory of the actual baseline: strict-TypeScript modules under `src/` (list/count discovered from files), legacy top-level `.mjs` CLIs and non-test `scripts/lib` modules, tests, compatibility wrappers/legacy entry points, portable `skills/*/scripts` helpers, frozen eval corpus/fixtures and generated/template surfaces; verified current typecheck command/wiring (`npm run typecheck` in `.github/workflows/skills.yml` and check catalog), dependency-cruiser kernel purity/inward, no-cycle, domain-no-eval-lab, skill self-containment, repo-runtime-no-skills and explicit debt-edge rules, Node 24 native TS execution and actual strict `tsconfig.json` flags/include (`src/**/*.ts`). (source: SPEC-0192 OB-1).
- [required] [OB-2] It MUST write explicit migration rules covering: new shared domain/effect-adapter/CLI code uses strict Node 24 native erasable TypeScript by default; incremental coherent-slice migration behind legacy wrappers with old/new output/exit/ export parity and no behavior+typing changes in one move; prohibition on new unchecked `any`, blanket `@ts-ignore`/`@ts-expect-error`, non-null escapes and `as` escape hatches in typed production code with explicit boundary validation/discriminated unknown states; test placement/discovery truthfully documenting `.mjs` test discovery and that typed test paths are not automatically discovered without approved wiring; preserved kernel/eval/ cycle/portable-skill/effect-adapter boundaries and future CLI-only library confinement; explicit exception taxonomy (legacy maintained `.mjs`, compatibility wrapper, portable skill, frozen corpus/fixture, generated/ template) with owner/reason/removal condition; deferred decisions for Biome/lint-format (unmodified SPEC-0153 pilot result), property/mutation #123, coverage and arbitrary quotas. (source: SPEC-0192 OB-2).
- [required] [OB-3] It MUST update `docs/architecture.md` and `CONTRIBUTING.md` concisely to state/link the exact rules and checklist without a new policy layer, invented commands or contradiction. (source: SPEC-0192 OB-3).
- [required] [OB-4] It MUST add model-free `scripts/lib/typescript-migration-rules.test.mjs` using only temp fixtures with cleanup that verifies tsconfig flags/include/typed module discovery, mandatory typecheck/boundary wiring in workflow/catalog and dependency-cruiser rule structure, runs bounded positive/negative `tsc` fixtures with the pinned local TypeScript (valid passes, invalid/forbidden fixture fails; no npx/network), exercises native Node 24 `.ts` execution/import without build, and proves a valid boundary shape passes while a forbidden effect/eval-lab/cycle/skill-reverse shape fails via the pinned local tool or a truthful deterministic rule-contract assertion with stated limitation; it must assert explicit exception/config consistency and never write the real repository/global state. (source: SPEC-0192 OB-4).
- [required] [OB-5] It MUST NOT perform `.mjs` source migration, modify `src/**`, `scripts` production modules, skills, contracts, schemas or existing tests (source: SPEC-0192 OB-5).
- [required] [OB-6] MUST NOT add dependencies/devDependencies/lockfile/package scripts/CI workflow/catalog policy changes, Biome/lint/format tooling or bulk formatting, custom AST scanner/threshold framework, coverage/line quota, new gate/policy/agent layer, D4/D8 diagrams, historical rewrite or `docs/README.md` edit (closure bookkeeping) (source: SPEC-0192 OB-6).
- [required] [OB-7] MUST NOT mutate global/real projects, leave temp files or make paid/model/network draws/tag. (source: SPEC-0192 OB-7).
- [required] [OB-8] It MUST create `docs/evals/typescript-migration-rules.md` with exact commands/ results/inventory/fixture outcomes/executable-vs-review-only limits/ observed-vs-unverified limits and update this spec Results/status implemented with exact counts and only 6 declared files changed. (source: SPEC-0192 OB-8).
- [suggested] [OB-9] It SHOULD keep rules concise/current, reuse existing tooling/config/tests without duplication, preserve historical evidence and commit locally Conventional Commit without push. (source: SPEC-0192 OB-9).

## Entities

- [required] actual typed/legacy/exception inventory with reproducible counts; verified strict tsconfig flags/include/NodeNext/noEmit/erasableSyntaxOnly/native Node 24 execution; mandatory typecheck in skills.yml/check-catalog and dependency-cruiser kernel/no-cycle/eval-lab/skill/explicit-debt rules; migration rules new strict TS default/coherent-slice/thin-wrapper/parity/no behavior+typing mix/prohibited new any-ts-ignore-non-null-as escapes/boundary unknown validation/test discovery truthfulness/no false `.ts` auto-discovery/explicit exception taxonomy owner-reason-removal/future CLI-only confinement/deferred Biome-lint-property-coverage-quotas; architecture/CONTRIBUTING concise links; executable test actual config/CI/catalog/depcruise structure + temp positive/negative tsc fixtures using pinned local TypeScript/native Node24 `.ts` execution + real boundary positive/negative fixture/rule-contract with honest limitation/exception consistency/no global writes/cleanup; evidence exact commands/results/counts/limits/executable-vs-review-only/observed-vs-unverified; only 6 files; no production migration/deps/lockfile/scripts/workflow/policy/schema/history/docs README/paid draw/tag (source: SPEC-0192 Prompt Notes Entities).

## Approach

- [required] Inspect actual files/config/gates/workflow/catalog/architecture records; count typed/legacy/exceptions; write precise migration rules/inventory and link them from architecture/CONTRIBUTING; add model-free red-first positive/negative guardrail fixtures for config/tsc/native runtime/boundary; run repo gates and record evidence/limits; update spec Results/status implemented; confirm exact files; commit locally (source: SPEC-0192 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/architecture/typescript-migration-rules.md` (source: SPEC-0192 files)
- [write] `scripts/lib/typescript-migration-rules.test.mjs` (source: SPEC-0192 files)
- [write] `docs/evals/typescript-migration-rules.md` (source: SPEC-0192 files)
- [write] `docs/architecture.md` (source: SPEC-0192 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0192 files)
- [write] `docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md` (source: SPEC-0192 files)
- [read] docs/decisions/ADR-0007-modular-node-typescript-core.md (source: SPEC-0192 source docs)
- [read] docs/decisions/ADR-0008-narrow-pure-kernel.md (source: SPEC-0192 source docs)
- [read] docs/architecture.md (source: SPEC-0192 source docs)
- [read] CONTRIBUTING.md (source: SPEC-0192 source docs)
- [read] tsconfig.json (source: SPEC-0192 source docs)
- [read] package.json (source: SPEC-0192 source docs)
- [read] .dependency-cruiser.mjs (source: SPEC-0192 source docs)
- [read] .github/workflows/skills.yml (source: SPEC-0192 source docs)
- [read] scripts/lib/check-catalog.mjs (source: SPEC-0192 source docs)
- [read] docs/evals/architecture-core.md (source: SPEC-0192 source docs)
- [read] docs/evals/architecture-tooling.md (source: SPEC-0192 source docs)
- [read] docs/evals/architecture-boundaries.md (source: SPEC-0192 source docs)
- [read] docs/evals/architecture-assurance.md (source: SPEC-0192 source docs)
- [read] docs/evals/architecture-kernel.md (source: SPEC-0192 source docs)
- [read] `backlog/tasks/task-218 - architecture-TypeScript-migration-rules-and-boundary-ratchet-baseline.md` (source: SPEC-0192 source docs)

## Operations

- [required] Step 1: inspect actual source/config/gates/workflow/catalog and compute reproducible inventory counts/categories/exceptions; verify tsconfig/typecheck/boundary facts; design rules/inventory. (source: SPEC-0192 Scope F0–F1, AC-1)
- [required] Step 2: write `docs/analysis/architecture/typescript-migration-rules.md` inventory/rules/exception taxonomy and concise updates to `docs/architecture.md` and `CONTRIBUTING.md`; no new policy/commands. (source: SPEC-0192 Scope F1, AC-2)
- [required] Step 3: add model-free `scripts/lib/typescript-migration-rules.test.mjs` verifying actual tsconfig/CI/catalog/depcruise config, positive/negative temp `tsc` fixtures with pinned local TypeScript, native Node24 `.ts` execution without build, boundary positive/negative fixture/rule-contract with honest limitation, exception/config consistency, temp cleanup/no repo/global writes; run `node --test scripts/lib/typescript-migration-rules.test.mjs`, `npx tsc --noEmit`, `npm run --silent boundaries`. (source: SPEC-0192 Scope F2, AC-3)
- [required] Step 4: write `docs/evals/typescript-migration-rules.md` exact commands/results/counts/limits/executable-vs-review-only/observed-vs-unverified; update spec Results/status implemented; run all declared gates/spec-check `--base HEAD~1`; confirm only 6 declared files changed; commit locally Conventional Commit; no push/tag. (source: SPEC-0192 Scope F2, AC-4, AC-5)

## Norms

- [required] Truthful baseline/exceptions, reuse existing tools/config without custom analyzer/duplication, explicit executable-vs-review-only distinction, preserve historical evidence/current behavior, honest observed-vs-unverified limits, Conventional Commit locally, no push (source: SPEC-0192 Prompt Notes Norms).

## Safeguards

- [required] Never migrate/bulk-convert production `.mjs` or change existing behavior/tests/config gates; never add dependencies/lockfile/package scripts/CI workflow/policy/agent/Biome/lint/format/custom AST scanner/threshold; never claim `.ts` tests auto-discovered or review-only rules enforced; never fake fixture results/network/npx/model/coverage/mutation/policy claims; never mutate real repo/global/leave temp files; never edit docs/README.md or files outside 6 declared; never perform #120/#122/#112 migration/assessment/diagram work or paid draw/tag (source: SPEC-0192 Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Verify analysis inventory reproducible counts/classes/exceptions, verified gates/flags/include; inspect files and rerun documented counts. (source: SPEC-0192 AC-1)
- [required] [AC-2] Verify rules cover default/coherent-slice/thin-wrapper parity/prohibited escapes/native Node24/test discovery truth/exceptions/future CLI confinement/deferred Biome-lint-property; architecture/CONTRIBUTING links concise and accurate; inspect diff/docs. (source: SPEC-0192 AC-2)
- [required] [AC-3] Verify `scripts/lib/typescript-migration-rules.test.mjs` passes actual config/CI/catalog/depcruise assertions, positive/negative temp tsc fixtures, native Node24 `.ts` execution, boundary positive/negative fixture/rule-contract, exception consistency, cleanup/no repo writes; run test/tsc/boundaries. (source: SPEC-0192 AC-3)
- [required] [AC-4] Verify `docs/evals/typescript-migration-rules.md` exact commands/results/counts/limits/executable-vs-review-only/observed-vs-unverified and no production/dependency/policy change; docs-assurance/transparency/catalog/evidence/skills/eval checks green. (source: SPEC-0192 AC-4)
- [required] [AC-5] Verify only 6 declared files changed and all listed gates/spec-check pass. (source: SPEC-0192 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 6 declared files changed, and this spec's Results and status are updated.
