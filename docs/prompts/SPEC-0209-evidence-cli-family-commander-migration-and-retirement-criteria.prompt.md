---
spec: SPEC-0209
spec_sha: d07d3597043546ce46203fdd064b06a56560d78429170a642cc95786074e3249
contract_sha: f35d1d3c0c2f86b228ae383e313f14662189d652624a0570debc69eb04cd144d
---

# Implementation Prompt: SPEC-0209 Evidence read-only CLI family Commander migration and pilot retirement criteria

## Source Spec

- docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md

## Requirements

- [required] [OB-1] The implementation MUST define the evidence family (`run`, `audit`, `status`, `list`, `show`, `explain`, `pending`, `context`) in typed strict-TypeScript registry metadata and pure handlers under `src/cli/` (`evidence-registry.ts`, `commands/evidence.ts`, wired in `main.ts`) and route the `evidence` noun from `bin/peritia.mjs` through the lazy `src/cli/main.ts` import, removing duplicated evidence help/verb definitions and static evidence dispatch from the launcher. (source: SPEC-0209 OB-1).
- [required] [OB-2] The implementation MUST preserve the frozen `cli-contract-v1` observable contract exactly: all 43 help texts (including `evidence` and every evidence verb), 88 wrapper errors, 12 golden cases, 37 parity cases, prototype-key rejection, no-child wrapper failures, unchanged stdout/stderr/exit/signal behavior and unchanged argv forwarding (including `evidence run|audit` to their existing scripts and `evidence <query>` to `scripts/evidence-context.mjs`), without modifying `scripts/lib/fixtures/cli-contract-v1.json` or the existing `cli-contract.test.mjs`, `cli-pilot.test.mjs` and `cli.test.mjs` assertions. (source: SPEC-0209 OB-2).
- [required] [OB-3] The implementation MUST keep Commander imports confined to `src/cli/**` (and existing `main.ts`/`errors.ts` importers so the pilot source assertions stay true) with parsing using `exitOverride`/configured output and no `process.exit`, direct stream writes, filesystem, process, network, model or trust policy inside the new pure registry/handler modules. (source: SPEC-0209 OB-3).
- [required] [OB-4] The implementation MUST add a model-free `scripts/lib/cli-evidence.test.mjs` that compares the pure outcome against the frozen evidence fixture and an independent native `node:util` `parseArgs`/static control over representative help/valid/invalid/prototype/`--`/duplicate/unknown-option/argv-passthrough cases, traps `process.exit`/stream writes, proves bin no-child help/error and forwarded child argv parity, snapshots the isolated read-only workspace/cleanup, checks commander source confinement and requires the new `src/cli` files in the release archive allowlist metadata. (source: SPEC-0209 OB-4).
- [required] [OB-5] The implementation MUST NOT retire or behaviorally change the capability pilot's transitional wrapping in this slice (source: SPEC-0209 OB-5).
- [required] [OB-6] The implementation MUST document explicit, testable retirement criteria for the capability pilot's transitional wrapping (`allowUnknownOption(true)`/`allowExcessArguments(true)`, fallback-forward catch, frozen-help subclass and wrapper-owned `validateCapabilityShowSyntax`/missing-value diagnostics) tied to a future formally versioned contract, complete family migration or Commander-native syntax equivalence. (source: SPEC-0209 OB-6).
- [required] [OB-7] The implementation MUST update `scripts/lib/release-archive.mjs` required runtime files/rationale for the new `src/cli` modules and keep deterministic archive build/verify and clean-consumer smoke passing (source: SPEC-0209 OB-7).
- [required] [OB-8] The implementation MUST update `docs/cli.md`, `docs/architecture.md` (D3/D8 collapsed nodes, measured counts and accessible text), the D3/D8 rows in `docs/diagrams/README.md`, and `docs/guides/release-archive.md` to reflect the actual two Commander-owned families and measured graph. (source: SPEC-0209 OB-8).
- [required] [OB-9] The implementation MUST create `docs/evals/cli-evidence-migration.md` recording exact model-free commands/results/counts, frozen fixture digest, parity/control outcomes, archive required-file/closure observations, #116-style timing samples where measured, retirement criteria and honest limits (single host, no live publish/tag). (source: SPEC-0209 OB-9).
- [required] [OB-10] The implementation MUST NOT add or change any verb, option, alias, help text, error wording, exit code, JSON shape, output formatting, dependency, package script, lockfile, CI workflow, policy, schema, storage format, authority or historical evidence/spec/ADR (source: SPEC-0209 OB-10).
- [required] [OB-11] The implementation MUST NOT edit `docs/README.md`. (source: SPEC-0209 OB-11).
- [required] [OB-12] The implementation MUST NOT change files outside the declared list or leave temporary fixtures behind. (source: SPEC-0209 OB-12).
- [suggested] [OB-13] The implementation SHOULD reuse pure shared helpers inside `src/cli/main.ts` without changing capability pilot outcomes/assertions, and include a negative control showing the parity oracle detects a deliberate drift instead of being tautological. (source: SPEC-0209 OB-13).

## Entities

- [required] A bounded migration of the read-only evidence CLI family to typed Commander definitions and pure handlers under `src/cli/**` with a thin launcher, preserved frozen contract, independent model-free parity tests, archive metadata adjustments, synced CLI/architecture/registry docs, an evidence page and explicit pilot retirement criteria; no behavior, dependency or release change. (source: SPEC-0209 Prompt Notes Entities).
- [required] Files and evidence scope: `src/cli/main.ts`, `src/cli/evidence-registry.ts`, `src/cli/commands/evidence.ts`, `bin/peritia.mjs`, `scripts/lib/cli-evidence.test.mjs`, `scripts/lib/release-archive.mjs`, `docs/cli.md`, `docs/architecture.md`, `docs/diagrams/README.md`, `docs/guides/release-archive.md`, `docs/evals/cli-evidence-migration.md`, `docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md` (source: SPEC-0209 Prompt Notes Entities).

## Approach

- [required] Read the declared sources, ADR-0011 and frozen fixture, implement only this bounded family migration reusing the proven pilot pattern, verify against the frozen contract and an independent native control plus the declared gates, record exact evidence/results/limits and retirement criteria, update spec Results/status and commit locally without push or tag. (source: SPEC-0209 Prompt Notes Approach).
- [required] Read declared sources and current implementation, implement only this bounded slice, preserve compatibility/authority/format contracts, use isolated model-free fixtures and cleanup, record exact evidence/results/limits, run all declared gates/spec-check, commit locally without push or tag (source: SPEC-0209 Prompt Notes Approach).

## Structure

- [write] `src/cli/main.ts` (source: SPEC-0209 files)
- [write] `src/cli/evidence-registry.ts` (source: SPEC-0209 files)
- [write] `src/cli/commands/evidence.ts` (source: SPEC-0209 files)
- [write] `bin/peritia.mjs` (source: SPEC-0209 files)
- [write] `scripts/lib/cli-evidence.test.mjs` (source: SPEC-0209 files)
- [write] `scripts/lib/release-archive.mjs` (source: SPEC-0209 files)
- [write] `docs/cli.md` (source: SPEC-0209 files)
- [write] `docs/architecture.md` (source: SPEC-0209 files)
- [write] `docs/diagrams/README.md` (source: SPEC-0209 files)
- [write] `docs/guides/release-archive.md` (source: SPEC-0209 files)
- [write] `docs/evals/cli-evidence-migration.md` (source: SPEC-0209 files)
- [write] `docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md` (source: SPEC-0209 files)
- [read] `backlog/tasks/task-236 - cli-migrate-read-only-evidence-query-family-to-Commander.md` (source: SPEC-0209 source docs)
- [read] `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` (source: SPEC-0209 source docs)
- [read] `docs/cli.md` (source: SPEC-0209 source docs)
- [read] `docs/evals/cli-commander-pilot.md` (source: SPEC-0209 source docs)
- [read] `docs/evals/cli-contract-inventory.md` (source: SPEC-0209 source docs)
- [read] `docs/guides/release-archive.md` (source: SPEC-0209 source docs)
- [read] `docs/architecture.md` (source: SPEC-0209 source docs)
- [read] `docs/diagrams/README.md` (source: SPEC-0209 source docs)
- [read] `docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md` (source: SPEC-0209 source docs)
- [read] `docs/specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md` (source: SPEC-0209 source docs)
- [read] `docs/specs/active/SPEC-0208-evidence-context-decomposition.md` (source: SPEC-0209 source docs)
- [read] `bin/peritia.mjs` (source: SPEC-0209 source docs)
- [read] `src/cli/main.ts` (source: SPEC-0209 source docs)
- [read] `src/cli/registry.ts` (source: SPEC-0209 source docs)
- [read] `src/cli/errors.ts` (source: SPEC-0209 source docs)
- [read] `src/cli/commands/capabilities.ts` (source: SPEC-0209 source docs)
- [read] `scripts/lib/fixtures/cli-contract-v1.json` (source: SPEC-0209 source docs)
- [read] `scripts/lib/cli-contract.test.mjs` (source: SPEC-0209 source docs)
- [read] `scripts/lib/cli-pilot.test.mjs` (source: SPEC-0209 source docs)
- [read] `scripts/lib/cli.test.mjs` (source: SPEC-0209 source docs)
- [read] `scripts/lib/release-archive.mjs` (source: SPEC-0209 source docs)

## Operations

- [required] Step 1: read the declared specs/ADRs/source and inspect actual current behavior, boundaries and tests before editing (source: SPEC-0209 Scope).
- [required] Step 2: implement the bounded slice in the declared files with isolated temp fixtures/cleanup and no unrelated edits (source: SPEC-0209 Scope).
- [required] Step 3: verify every acceptance criterion and edge/negative case, write the evidence page with exact commands/results/limits and update this spec's Results/status (source: SPEC-0209 Scope).
- [required] Step 4: run all declared tests/gates, confirm exactly the declared files changed and worktree clean, and commit locally with a Conventional Commit without push/tag (source: SPEC-0209 Scope).

## Norms

- [required] Evidence over opinion; preserve observable behavior and frozen fixture bytes; keep parsing pure and effect-free; isolate temp fixtures and clean up; distinguish observed results from unverified platform/publication claims. (source: SPEC-0209 Prompt Notes Norms).

## Safeguards

- [required] Never edit files outside the declared list, change CLI contract/help/options/dependencies/package/lock/CI/policy/schema/authority, weaken or modify the frozen fixture or existing assertions, rewrite historical evidence, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint. (source: SPEC-0209 Prompt Notes Safeguards).

## Verification

- [required] Verify AC-1: `peritia evidence` (all eight verbs, help/errors/parity/golden/prototype/no-child/forwarding) is owned by typed Commander definitions/handlers under `src/cli/**` with thin launcher routing, and the frozen `cli-contract-v1` fixture and existing CLI tests remain byte/behavior-identical and green. (source: SPEC-0209 AC-1).
- [required] Verify AC-2: `scripts/lib/cli-evidence.test.mjs` passes model-free, proves independent control parity/non-vacuity, no `process.exit`/direct writes/effects in pure modules, exact forwarding/read-only/no-child behavior, commander confinement and archive required-file metadata. (source: SPEC-0209 AC-2).
- [required] Verify AC-3: Explicit capability pilot transitional-wrapping retirement criteria are documented and no pilot behavior is retired or changed in this slice. (source: SPEC-0209 AC-3).
- [required] Verify AC-4: `docs/cli.md`, `docs/architecture.md` D3/D8 and registry row, `docs/guides/release-archive.md` and `docs/evals/cli-evidence-migration.md` truthfully record the two-family Commander layout, measured counts/results/limits and unchanged contract. (source: SPEC-0209 AC-4).
- [required] Verify AC-5: Only the declared files change; no new/altering verb/option/help behavior, dependency/package/lock/CI/policy/schema/authority/history/docs README change; all declared gates pass and spec-check holds. (source: SPEC-0209 AC-5).

Done when every acceptance criterion passes, every listed gate is green with only the declared files changed, and this spec's Results and status are updated.
