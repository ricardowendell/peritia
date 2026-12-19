---
spec: SPEC-0194
spec_sha: fdead80a5b8dd84459b0a26e965b38511b997039916cd073c86822aae61f548d
contract_sha: c14db61704175bde75dbe97b88250477e07f9e2afbebceb324f7ea882b25ae52
---

# Implementation Prompt: SPEC-0194 Frozen CLI contract inventory and Commander runtime dependency/distribution decision

## Source Spec

- docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md

## Requirements

- [required] [OB-1] The implementation MUST create `docs/analysis/architecture/cli-contract-inventory.md` inventorying actual baseline `bin/peritia.mjs` (counts of lines/help constants/commands/options discovered from file/runtime) covering every top-level/noun/verb/alias/help/ option/default/repeatability/exit/stdout/stderr/no-child/direct-script parity/read-only-paid-authority boundary and documented normalization/limits. (source: SPEC-0194 OB-1).
- [required] [OB-2] It MUST create deterministic `scripts/lib/fixtures/cli-contract-v1.json` and model-free `scripts/lib/cli-contract.test.mjs` golden tests using temp fixtures/isolated environment and cleanup/no repo-global mutation/no network/ model that cover `--help`/`-h`/`help`, `--version`/`-v`, all noun/verb usage/ invalid forms, unknown/duplicate/missing option/value, extra args, comma lists, paths with spaces, JSON shapes/exits, `--`, invalid usage exit 2 with empty stdout/stderr diagnostics and no child spawn sentinel, wrapper-vs-direct script parity, passthrough options and deterministically testable signal/exit forwarding; normalize volatile paths/time; assert fixture/hash and fail on behavior drift; do not edit bin/peritia.mjs or existing tests. (source: SPEC-0194 OB-2).
- [required] [OB-3] It MUST create accepted `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` under existing ADR conventions (status/date/authority/source/context/decision/ alternatives/consequences/related) recording the human-approved plan decision (2026-12-19 recommended distribution): adopt Commander as single production CLI parsing library confined to `src/cli/**` with no domain policy/effects in callbacks and exact frozen behavior preservation; one exact pinned runtime dependency `commander` currently 15.1.0 (verify actual registry/lock/engines/ license/MIT/zero deps/integrity/provenance/advisory limits at implementation, do not guess or silently change on hard constraint failure; document native/ static fallback), promote from existing dev-transitive presence only through this ADR; distribution decision: self-contained archive includes exact allowlisted runtime dependency closure with LICENSE/provenance/integrity metadata preserving offline zero-install consumer workflow, clean checkout uses npm ci/dev deps never copied, no consumer npm ci --omit=dev or build-time bundle unless later ADR; rejected alternatives/status quo/vendored/npm install/ bundler with tradeoffs; consequences/rollback native-static/remove dependency- allowlist-tests, human-gated exact pin upgrade/advisory review, #111/#71 constraints; update docs/decisions/README.md index. (source: SPEC-0194 OB-3).
- [required] [OB-4] It MUST create `docs/evals/cli-contract-inventory.md` exact commands/results/counts/fixture digest/case outcomes/coverage/observed-vs-unverified limits/ADR verification results and state no dependency/package-lock/archive/CLI code output changed in this slice. (source: SPEC-0194 OB-4).
- [required] [OB-5] It MUST NOT import Commander or add dependencies/devDependencies/ package.json/package-lock changes, src/cli code, bin changes, boundary config, archive allowlist/consumer smoke changes, CLI behavior/help/UX drift/new verbs, package scripts/CI/policy/agent/catalog change, schema/behavior changes, #119/#112/#120/#123/#114 work, historical rewrite/docs README edit, global/real mutation, or paid/model/network draw/tag. (source: SPEC-0194 OB-5).
- [suggested] [OB-6] It SHOULD keep fixture reviewable/deterministic, normalize only truly volatile fields, reuse existing test patterns without duplicating huge suites, record real verification limits, update spec Results/status implemented exact counts and 7 declared files, run all declared gates/spec-check and commit locally Conventional Commit without push. (source: SPEC-0194 OB-6).

## Entities

- [required] actual bin/peritia.mjs 1126-line/43-help baseline nouns/verbs/aliases/options/defaults/repeatability/help/usage/exit/stdout/stderr/no-child/direct parity/authority-paid boundaries/counts discovered from source/runtime; frozen deterministic cli-contract-v1 fixture + model-free golden tests help/version/noun-verb usage/invalid unknown-duplicate-missing-value/extra args/comma lists/paths spaces/JSON/`--`/exit2-empty-diagnostics-no-child sentinel/wrapper-direct parity/passthrough/deterministic signal-exit normalization/temp fixtures/isolated env/cleanup/no repo writes/no network/no model; accepted human-approved ADR-0011 Commander 15.1.0 exact pinned runtime dependency confined to src/cli, verified version/license MIT/engines Node>=22.12/zero runtime deps/integrity/provenance/advisory limits/no scanner clean claim/no guessed version/native-static fallback on hard failure, distribution self-contained archive exact allowlisted runtime closure + LICENSE + provenance/integrity preserving offline zero-install/no consumer npm install/no dev copy/no build bundle unless later ADR, rejected alternatives/status-quo/vendored/npm install/bundler, rollback/upgrade human-gated exact pin/#111/#71 constraints; decisions README index; evidence exact commands/results/counts/fixture hash/coverage limits/observed-vs-unverified/ADR verification and explicit no package-lock/archive/CLI code output change; only 7 files; no dependency/import/package/lock/archive/bin/scripts/CI/policy/schema/history rewrite/docs README/global mutation/paid draw/tag (source: SPEC-0194 Prompt Notes Entities).

## Approach

- [required] Inspect bin/peritia.mjs/existing CLI tests/scripts/docs to build complete inventory; freeze deterministic fixture/tests with normalization/no-child/parity/temp cleanup; verify Commander metadata/lock/license/engines/integrity/provenance limits and write accepted ADR-0011 + decisions index; record evidence exact commands/results/limits; update spec Results/status implemented; run gates/spec-check; commit locally (source: SPEC-0194 Prompt Notes Approach).

## Structure

- [write] `docs/analysis/architecture/cli-contract-inventory.md` (source: SPEC-0194 files)
- [write] `scripts/lib/fixtures/cli-contract-v1.json` (source: SPEC-0194 files)
- [write] `scripts/lib/cli-contract.test.mjs` (source: SPEC-0194 files)
- [write] `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` (source: SPEC-0194 files)
- [write] `docs/decisions/README.md` (source: SPEC-0194 files)
- [write] `docs/evals/cli-contract-inventory.md` (source: SPEC-0194 files)
- [write] `docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md` (source: SPEC-0194 files)
- [read] bin/peritia.mjs (source: SPEC-0194 source docs)
- [read] scripts/lib/cli.test.mjs (source: SPEC-0194 source docs)
- [read] docs/cli.md (source: SPEC-0194 source docs)
- [read] docs/decisions/README.md (source: SPEC-0194 source docs)
- [read] docs/decisions/ADR-0007-modular-node-typescript-core.md (source: SPEC-0194 source docs)
- [read] docs/decisions/ADR-0008-narrow-pure-kernel.md (source: SPEC-0194 source docs)
- [read] package.json (source: SPEC-0194 source docs)
- [read] package-lock.json (source: SPEC-0194 source docs)
- [read] scripts/lib/release-archive.mjs (source: SPEC-0194 source docs)
- [read] scripts/check-consumer-smoke.mjs (source: SPEC-0194 source docs)
- [read] docs/security/threat-model.md (source: SPEC-0194 source docs)
- [read] SECURITY.md (source: SPEC-0194 source docs)
- [read] docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md (source: SPEC-0194 source docs)
- [read] `backlog/tasks/task-220 - cli-frozen-CLI-contract-inventory-and-Commander-runtime-dependency-ADR.md` (source: SPEC-0194 source docs)

## Operations

- [required] Step 1: inspect current CLI/help/options/dispatch/tests/docs; compute complete inventory and deterministic fixture/case matrix/normalization/no-child/parity probes. (source: SPEC-0194 Scope F0, AC-1)
- [required] Step 2: verify Commander current metadata/lock/license/engines/zero runtime deps/integrity/provenance/advisory limits; write accepted ADR-0011 and decisions index; write golden fixture/test and run cli-contract/cli/full tests. (source: SPEC-0194 Scope F0–F1, AC-2, AC-3)
- [required] Step 3: write `docs/analysis/architecture/cli-contract-inventory.md` and `docs/evals/cli-contract-inventory.md` exact commands/results/counts/fixture hash/coverage/limits/ADR verification; state no dependency/package-lock/archive/CLI code change. (source: SPEC-0194 Scope F2, AC-4)
- [required] Step 4: update spec Results/status implemented; run all declared gates/spec-check `--base HEAD~1`; confirm only 7 declared files changed; commit locally Conventional Commit; no push/tag. (source: SPEC-0194 AC-5)

## Norms

- [required] Freeze behavior before change, truthful inventory/golden cases, human-approved exact-pin distribution decision, preserve CLI/legacy/authority behavior, deterministic model-free temp fixtures, observed-vs-unverified limits, Conventional Commit locally, no push (source: SPEC-0194 Prompt Notes Norms).

## Safeguards

- [required] Never add Commander import/dependency/package-lock/src-cli/bin/archive/boundary config changes here; never guess version/license/engines/integrity or claim clean security scan; never claim unmeasured signal/platform behavior; never modify/delete existing CLI behavior/tests/schemas/history; never copy dev deps/require consumer npm/network or add build; never mutate real repo/global/leave temp fixtures; never edit docs/README or files outside 7 declared; no paid/model/network draw/tag; no #112/#120/#123/#114 work (source: SPEC-0194 Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Verify inventory maps actual baseline commands/verbs/options/defaults/help/exit/stdout/stderr/no-child/direct parity counts/normalization/coverage gaps; inspect docs/source. (source: SPEC-0194 AC-1)
- [required] [AC-2] Verify deterministic fixture + `scripts/lib/cli-contract.test.mjs` model-free golden tests cover help/version/invalid/duplicate/missing/comma/paths/JSON/`--`/exit2-empty-no-child/parity/passthrough/deterministic signals/normalization/temp cleanup and fail on drift; run test. (source: SPEC-0194 AC-2)
- [required] [AC-3] Verify ADR-0011 follows conventions/records human-approved exact pin verification/license/engines/integrity/provenance/advisory limits/distribution/rejected alternatives/rollback/#111/#71; decisions README index; no guessed version/policy drift. (source: SPEC-0194 AC-3)
- [required] [AC-4] Verify evidence page exact commands/results/counts/fixture hash/limits/no package-lock/archive/CLI code change and docs-assurance/transparency/catalog/evidence green. (source: SPEC-0194 AC-4)
- [required] [AC-5] Verify only 7 declared files changed and all listed gates/spec-check pass. (source: SPEC-0194 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 7 declared files changed, and this spec's Results and status are updated.
