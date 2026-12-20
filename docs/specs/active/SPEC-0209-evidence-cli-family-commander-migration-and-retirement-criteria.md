---
id: SPEC-0209
title: Evidence read-only CLI family Commander migration and pilot retirement criteria
status: implemented
priority: high
milestone: V2.30.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-236
profile: feature
created_at: 2026-12-20
updated_at: 2026-12-20
source_docs:
  - backlog/tasks/task-236 - cli-migrate-read-only-evidence-query-family-to-Commander.md
  - 'https://github.com/ricardowendell/peritia/issues/122'
  - docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
  - docs/cli.md
  - docs/evals/cli-commander-pilot.md
  - docs/evals/cli-contract-inventory.md
  - docs/guides/release-archive.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md
  - docs/specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md
  - docs/specs/active/SPEC-0208-evidence-context-decomposition.md
  - bin/peritia.mjs
  - src/cli/main.ts
  - src/cli/registry.ts
  - src/cli/errors.ts
  - src/cli/commands/capabilities.ts
  - scripts/lib/fixtures/cli-contract-v1.json
  - scripts/lib/cli-contract.test.mjs
  - scripts/lib/cli-pilot.test.mjs
  - scripts/lib/cli.test.mjs
  - scripts/lib/release-archive.mjs
depends_on:
  - SPEC-0208-evidence-context-decomposition
blocks:
  - SPEC-0211-preview-release-readiness-verification-and-dogfood
files:
  - src/cli/main.ts
  - src/cli/evidence-registry.ts
  - src/cli/commands/evidence.ts
  - bin/peritia.mjs
  - scripts/lib/cli-evidence.test.mjs
  - scripts/lib/release-archive.mjs
  - docs/cli.md
  - docs/architecture.md
  - docs/diagrams/README.md
  - docs/guides/release-archive.md
  - docs/evals/cli-evidence-migration.md
  - docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md
tests:
  - node --test scripts/lib/cli-evidence.test.mjs
  - node --test scripts/lib/cli-contract.test.mjs
  - node --test scripts/lib/cli-pilot.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/validate-skills.mjs --root skills
  - node scripts/eval.mjs check --root skills
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0209-evidence-cli-family-commander-migration-and-retirement-criteria.md --base HEAD~1
---

# SPEC-0209: Evidence read-only CLI family Commander migration and pilot retirement criteria

> **V2.30.0 bounded slice.** Migrate the read-only evidence command family
> (`peritia evidence status|list|show|explain|pending|context`, preserving
> `evidence run|audit` forwarding and the entire evidence noun behavior) from
> `bin/peritia.mjs` static dispatch into the typed Commander registry under
> `src/cli/**`, following the `capability` pilot pattern. Preserve the frozen
> `cli-contract-v1` observable contract exactly, add independent model-free
> tests and record explicit retirement criteria for the capability pilot's
> transitional wrapping. No new verbs/options/behavior, dependency, package or
> CI change, schema/authority change or tag.

## Purpose

`SPEC-0194`/`SPEC-0195` (ADR-0011) confined the single Commander runtime
dependency to `src/cli/**` and proved the pattern on `capability
list|show|doctor`, leaving all other command families in static dispatch. The
V2.30.0 plan selects the read-only evidence query family as the next bounded
family after evidence stabilization (`SPEC-0208`). Migrating it removes
duplicated static evidence definitions/help/error strings from the launcher
while proving the migration pattern generalizes and documenting when the
capability pilot's transitional wrapping (tolerated unknown options/excess
arguments, fallback forwarding and wrapper-owned syntax validation) can be
retired without silent CLI contract drift.

## User Outcome

Consumers get the same `peritia evidence` help, errors, argv forwarding,
outputs, exit codes, no-child behavior and read-only guarantees with no
observable change, now parsed by typed Commander definitions/handlers under
`src/cli/**`; maintainers get an independent Commander-versus-native oracle,
a truthful CLI/architecture/archive record and explicit, testable retirement
criteria for the pilot's transitional wrapping. No release or tag is cut.

## Scope

- The implementation MUST define the evidence family (`run`, `audit`, `status`, `list`, `show`, `explain`, `pending`, `context`) in typed strict-TypeScript registry metadata and pure handlers under `src/cli/` (`evidence-registry.ts`, `commands/evidence.ts`, wired in `main.ts`) and route the `evidence` noun from `bin/peritia.mjs` through the lazy `src/cli/main.ts` import, removing duplicated evidence help/verb definitions and static evidence dispatch from the launcher.
- The implementation MUST preserve the frozen `cli-contract-v1` observable contract exactly: all 43 help texts (including `evidence` and every evidence verb), 88 wrapper errors, 12 golden cases, 37 parity cases, prototype-key rejection, no-child wrapper failures, unchanged stdout/stderr/exit/signal behavior and unchanged argv forwarding (including `evidence run|audit` to their existing scripts and `evidence <query>` to `scripts/evidence-context.mjs`), without modifying `scripts/lib/fixtures/cli-contract-v1.json` or the existing `cli-contract.test.mjs`, `cli-pilot.test.mjs` and `cli.test.mjs` assertions.
- The implementation MUST keep Commander imports confined to `src/cli/**` (and existing `main.ts`/`errors.ts` importers so the pilot source assertions stay true) with parsing using `exitOverride`/configured output and no `process.exit`, direct stream writes, filesystem, process, network, model or trust policy inside the new pure registry/handler modules.
- The implementation MUST add a model-free `scripts/lib/cli-evidence.test.mjs` that compares the pure outcome against the frozen evidence fixture and an independent native `node:util` `parseArgs`/static control over representative help/valid/invalid/prototype/`--`/duplicate/unknown-option/argv-passthrough cases, traps `process.exit`/stream writes, proves bin no-child help/error and forwarded child argv parity, snapshots the isolated read-only workspace/cleanup, checks commander source confinement and requires the new `src/cli` files in the release archive allowlist metadata.
- The implementation MUST NOT retire or behaviorally change the capability pilot's transitional wrapping in this slice, and MUST document explicit, testable retirement criteria for it (`allowUnknownOption(true)`/`allowExcessArguments(true)`, fallback-forward catch, frozen-help subclass and wrapper-owned `validateCapabilityShowSyntax`/missing-value diagnostics) tied to a future formally versioned contract, complete family migration or Commander-native syntax equivalence.
- The implementation MUST update `scripts/lib/release-archive.mjs` required runtime files/rationale for the new `src/cli` modules and keep deterministic archive build/verify and clean-consumer smoke passing, and MUST update `docs/cli.md`, `docs/architecture.md` (D3/D8 collapsed nodes, measured counts and accessible text), the D3/D8 rows in `docs/diagrams/README.md`, and `docs/guides/release-archive.md` to reflect the actual two Commander-owned families and measured graph.
- The implementation MUST create `docs/evals/cli-evidence-migration.md` recording exact model-free commands/results/counts, frozen fixture digest, parity/control outcomes, archive required-file/closure observations, #116-style timing samples where measured, retirement criteria and honest limits (single host, no live publish/tag).
- The implementation MUST NOT add or change any verb, option, alias, help text, error wording, exit code, JSON shape, output formatting, dependency, package script, lockfile, CI workflow, policy, schema, storage format, authority or historical evidence/spec/ADR, and MUST NOT edit `docs/README.md`.
- The implementation MUST NOT change files outside the declared list or leave temporary fixtures behind.
- The implementation SHOULD reuse pure shared helpers inside `src/cli/main.ts` without changing capability pilot outcomes/assertions, and include a negative control showing the parity oracle detects a deliberate drift instead of being tautological.

## Non-Goals

- Out of scope: migrating any other CLI family, changing the capability pilot's observable behavior or retiring its transitional wrapping now, adding verbs/options/aliases/help changes, a CLI contract v2/typeset redesign, dependency/package/lockfile/CI/policy/schema/storage/authority changes, bulk `.mjs` conversion, historical evidence/spec/ADR rewrites, `docs/README.md` edits, tags/pushes, release publication, paid model draws or network calls during validation.
- Remaining CLI families (`eval`, `skill`, `review`, `spec`, `implementation`, `bootstrap`, `activation`, `init`, `doctor`) stay on static dispatch.

## Acceptance Criteria

1. `peritia evidence` (all eight verbs, help/errors/parity/golden/prototype/no-child/forwarding) is owned by typed Commander definitions/handlers under `src/cli/**` with thin launcher routing, and the frozen `cli-contract-v1` fixture and existing CLI tests remain byte/behavior-identical and green.
2. `scripts/lib/cli-evidence.test.mjs` passes model-free, proves independent control parity/non-vacuity, no `process.exit`/direct writes/effects in pure modules, exact forwarding/read-only/no-child behavior, commander confinement and archive required-file metadata.
3. Explicit capability pilot transitional-wrapping retirement criteria are documented and no pilot behavior is retired or changed in this slice.
4. `docs/cli.md`, `docs/architecture.md` D3/D8 and registry row, `docs/guides/release-archive.md` and `docs/evals/cli-evidence-migration.md` truthfully record the two-family Commander layout, measured counts/results/limits and unchanged contract.
5. Only the declared files change; no new/altering verb/option/help behavior, dependency/package/lock/CI/policy/schema/authority/history/docs README change; all declared gates pass and spec-check holds.

## Open Questions

None.

## Prompt Notes

- **Entities:** A bounded migration of the read-only evidence CLI family to typed Commander definitions and pure handlers under `src/cli/**` with a thin launcher, preserved frozen contract, independent model-free parity tests, archive metadata adjustments, synced CLI/architecture/registry docs, an evidence page and explicit pilot retirement criteria; no behavior, dependency or release change.
- **Approach:** Read the declared sources, ADR-0011 and frozen fixture, implement only this bounded family migration reusing the proven pilot pattern, verify against the frozen contract and an independent native control plus the declared gates, record exact evidence/results/limits and retirement criteria, update spec Results/status and commit locally without push or tag.
- **Norms:** Evidence over opinion; preserve observable behavior and frozen fixture bytes; keep parsing pure and effect-free; isolate temp fixtures and clean up; distinguish observed results from unverified platform/publication claims.
- **Safeguards:** Never edit files outside the declared list, change CLI contract/help/options/dependencies/package/lock/CI/policy/schema/authority, weaken or modify the frozen fixture or existing assertions, rewrite historical evidence, mutate global state or push/tag; stop and report a blocker rather than bypassing a hard constraint.

## Results

Implemented in this worktree on Node `v24.22.3` / npm `11.19.1` (macOS arm64,
base `217b13e`), exactly the 12 declared files changed, no push or tag.
Offline dependencies were installed with
`npm ci --ignore-scripts --no-audit --no-fund --offline` (`node_modules/` ignored,
not committed).

- Added `src/cli/evidence-registry.ts` (typed metadata for the 8 evidence verbs
  plus frozen `evidence`/verb help and missing/unknown-verb diagnostics) and
  `src/cli/commands/evidence.ts` (pure option binding and forwarding handler)
  and wired `runEvidenceCli` in `src/cli/main.ts` using shared frozen-help and
  `exitOverride`/captured `configureOutput` helpers. `runCapabilityCli`
  outcomes are unchanged. New modules have no effects and do not import
  Commander; Commander imports remain exactly `src/cli/main.ts` and
  `src/cli/errors.ts`.
- `bin/peritia.mjs` (936 lines, down from 1,058) now routes `evidence` lazily
  through `../src/cli/main.ts` to `runEvidenceCli(rest)` and contains no
  evidence help constants, verb tables, script path constants or static
  evidence dispatch; capability routing and all other static dispatch are
  unchanged.
- Preserved the frozen `cli-contract-v1` fixture byte-identically (134,234
  bytes, SHA-256 `1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955`;
  43 help texts, 88 wrapper errors, 12 golden cases, 37 parity cases) and did
  not modify the fixture or existing `cli-contract.test.mjs`,
  `cli-pilot.test.mjs` or `cli.test.mjs` assertions. Evidence run/audit args
  and query `[verb, ...args]` forwarding, no-child wrapper errors/help,
  prototype-key rejection and stdout/stderr/exit behavior are unchanged.
- Added model-free `scripts/lib/cli-evidence.test.mjs` (5 tests): frozen
  fixture/registry pure outcomes; independent static/`node:util` `parseArgs`
  control over 52 representative argv cases with `process.exit`/stream writes
  trapped; pure handler/source Commander confinement/archive required-file
  checks; bin help/error no-child and forward/direct child-argv parity in an
  isolated read-only temp workspace with cleanup; and a 3-case deliberate-drift
  negative control.
- Updated `scripts/lib/release-archive.mjs` required runtime files and `bin`/
  `src` allowlist rationale for the two Commander-owned families without
  altering allowlist policy, deterministic build/verify or smoke behavior.
- Updated `docs/cli.md`, `docs/architecture.md` D3/D8 collapsed nodes/counts/
  accessible text, `docs/diagrams/README.md` D3/D8 rows and
  `docs/guides/release-archive.md` for the two Commander-owned families
  (`capability`, `evidence`) and measured boundaries graph (`172` modules, `556`
  dependencies, 0 violations/cycles from `170`/`553` at base; 163 repository
  modules including 6 CLI TS modules; +3 internal `src/cli` dependencies).
  Historical/undeclared docs and `docs/README.md` were not edited.
- Documented explicit testable capability-pilot transitional-wrapping
  retirement criteria (`allowUnknownOption(true)`/`allowExcessArguments(true)`,
  fallback-forward catch, frozen-help subclass and wrapper-owned
  `validateCapabilityShowSyntax`/missing-value diagnostics, tied to a formally
  versioned successor contract, complete family migration or explicit final
  exception, and Commander-native syntax equivalence) in `docs/cli.md` and
  `docs/evals/cli-evidence-migration.md`; nothing was retired or changed.
- Created `docs/evals/cli-evidence-migration.md` with exact model-free
  commands/results/counts, fixture digest, control/negative-control outcomes,
  archive closure/required-file observations, #116-style timing samples and
  honest single-host/unverified-publish limits.

Observed gates: `node --test scripts/lib/cli-evidence.test.mjs` (5/5),
`cli-contract.test.mjs` (9/9), `cli-pilot.test.mjs` (6/6), `cli.test.mjs`
(32/32), `release-archive.test.mjs` (16/16), `consumer-smoke.test.mjs` (5/5),
combined 73/73, `node --test scripts/lib/*.test.mjs` (738/738, `fail 0`),
`npx tsc --noEmit` (exit 0, empty output), `npm run --silent boundaries`
(172/556, 0 violations), check-docs-assurance (7 docs/2 SVG/7 Mermaid/0),
check-capability-transparency (6 docs), check-catalog (18 checks/4 profiles/7
intentional differences), check-evidence (6 documents/0/0), validate-skills
(18 SKILL.md all clear), eval check (137 cases, 135 runnable/2 manual, 135
staged, no findings), `npm run selftest` (exit 0), check-sensor-parity (2/2),
spec-check `--base HEAD~1` (exit 0 after the single local commit) and
`git diff --check` (exit 0). No
model/network/paid draw, push, tag, task or `.pdlc` edit occurred; only the 12
declared files changed and the worktree is clean.
