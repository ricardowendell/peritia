---
spec: SPEC-0195
spec_sha: 5e7e1f4ea76dcb8645a0d1e78c71b1378bbbd5bef61bc767d22f95180ada44c7
contract_sha: 796f2f681e521fd7ba4165494f31c7cb7e7e67605bcb30c15df5992ddd8de30c
---

# Implementation Prompt: SPEC-0195 Commander TypeScript CLI pilot and self-contained archive distribution

## Source Spec

- docs/specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md

## Requirements

- [required] [OB-1] The implementation MUST read merged SPEC-0192 rules, SPEC-0194 frozen CLI contract/golden fixture and accepted ADR-0011, then add exactly `"dependencies": {"commander":"15.1.0"}` to `package.json` and consistent exact `package-lock.json` root/commander integrity/version/dev-flag metadata after re-verifying metadata/license MIT/Node>=22.12/zero runtime deps/ provenance; no other runtime dependency/dev-dep/package-script/CI/identity change; if hard verification fails stop/fallback per ADR-0011 not guess. (source: SPEC-0195 OB-1).
- [required] [OB-2] It MUST add strict Node24-erasable TS `src/cli/registry.ts`, `src/cli/commands/capabilities.ts`, `src/cli/errors.ts`, `src/cli/main.ts`: single typed Commander definitions for `capability list|show|doctor`, `exitOverride`/configureOutput or equivalent no process.exit in parser/tests, handlers validate/translate typed options to existing capability-discovery behavior without shell/flag rewriting/domain policy/filesystem effects/trust changes, no duplicate definitions. (source: SPEC-0195 OB-2).
- [required] [OB-3] It MUST make `bin/peritia.mjs` a thin launcher routing pilot family through src/cli/main.ts/removing duplicate capability definitions while leaving every other command/help/dispatch unchanged, preserving the complete frozen `cli-contract-v1` contract exactly (help/usage/version/exit/stdout/stderr/no-child/direct parity/JSON/comma/ paths/passthrough/signal where deterministic; no UX drift; if exact constraints fail report blocker/fallback instead of bypassing/cheating). (source: SPEC-0195 OB-3).
- [required] [OB-4] It MUST add dependency-cruiser `cli-library-confinement` rule allowing commander only from `src/cli/**` (preserve existing rules/debt) with positive/negative evidence. (source: SPEC-0195 OB-4).
- [required] [OB-5] It MUST add model-free `scripts/lib/cli-pilot.test.mjs` comparing Commander pilot vs native `node:util` parseArgs/static control, golden contract regression unmodified, no process.exit, no-child invalid/read-only zero-write, source/static confinement/pilot handlers no effect policy, temp fixture cleanup, and keep `scripts/lib/cli.test.mjs`/golden tests green. (source: SPEC-0195 OB-5).
- [required] [OB-6] It MUST update `scripts/lib/release-archive.mjs`/tests so archive includes exactly allowlisted `node_modules/commander` package.json/runtime index.js/lib/** LICENSE and required metadata at exact version/provenance/license, rejects all other node_modules/dev deps/missing/extra/tamper/forbidden content, preserves deterministic byte-identical rebuild/manifest/checksum/format compatibility and adds truthful allowlist/required/license/provenance checks; builder stays Node-builtins-only. (source: SPEC-0195 OB-6).
- [required] [OB-7] It MUST update `scripts/check-consumer-smoke.mjs` and consumer-smoke tests to prove extracted archive runs offline isolated HOME/no global tools/no npm/network for pilot and existing commands using included dependency, and fresh runtime-only checkout after npm ci (no dev deps) runs offline by staging exact installed runtime closure (document prerequisite/method/limits), preserving skill/activation/rollback/upgrade smoke. (source: SPEC-0195 OB-7).
- [required] [OB-8] It MUST update `scripts/lib/check-catalog.mjs`/tests and `docs/evals/check-catalog.md` truthfully for exact runtime dependency/archive descriptions/prerequisites keeping catalog parity green and validator static; docs updates: README package identity/distribution one exact runtime dep/ MIT/allowlisted archive/offline/no publication claim, CONTRIBUTING prerequisites exact npm ci/runtime dep/no invented commands, SECURITY + threat-model supply-chain inventory/R-11/install/advisory/update/archive license/ provenance/residual no-scanner/network claim, release-archive guide archive contents/clean-checkout-vs-extracted offline/package identity, architecture thin CLI/CLI library confinement/one approved runtime CLI dependency ADR-0011, docs/cli current pilot wording preserving contract, and `docs/evals/cli-commander-pilot.md` exact commands/results/counts/dependency/ golden/control/archive/manifest/checksum/license/negative/offline smoke/ measured cold startup, archive bytes, footprint, owned parser delta/typecheck/ boundaries/test cost under existing #116 protocol raw samples/host/platform/ Node/npm/no threshold/observed-vs-unverified limits (no Linux/Windows local, no publication/live release, no full migration, no scanner clean claim). (source: SPEC-0195 OB-8).
- [required] [OB-9] It MUST NOT migrate other command families, change CLI UX/help/options/verbs, add second runtime/dev dep/package scripts/CI/bundler/second runtime/registry publish/tag/consumer npm install/dev copy, modify schemas/authority/activation/ evidence/review/policy/agents, implement #120/#112/#123/#114/#119, fabricate measurements/clean-scan/security claims, mutate real repo/global/leave temp files, rewrite historical evidence or edit `docs/README.md`/files outside 26 declared. (source: SPEC-0195 OB-9).
- [suggested] [OB-10] It SHOULD reuse existing helpers and frozen contract fixture, preserve exact behavior/parity and old keys/tests, update spec Results/status implemented exact counts, run all declared gates/spec-check, commit locally Conventional Commit without push. (source: SPEC-0195 OB-10).

## Entities

- [required] exact package.json dependencies commander 15.1.0 + consistent package-lock integrity/root/version/dev metadata after verifying metadata/license MIT/Node>=22.12/zero runtime deps/provenance/no other runtime dep/no package scripts/CI/identity change/no guessed version hard-constraint stop/fallback; strict Node24 erasable TS src/cli registry/errors/main/commands/capabilities single typed Commander definitions capability list/show/doctor exitOverride/configured output no process.exit/typed options translate existing capability behavior no shell/flag rewrite/domain policy/fs effects/trust changes; thin bin/peritia.mjs routes pilot through src/cli removing duplicate definitions while other commands unchanged; exact clipped frozen CLI contract preservation and no UX/help drift; dependency-cruiser cli-library-confinement Commander only src/cli positive/negative + existing rules; model-free cli-pilot tests Commander vs native util.parseArgs/static control + golden contract unmodified + no process.exit/no-child/read-only zero writes/source confinement/cleanup + cli.test kept green; release archive allowlist exact Commander package.json/index.js/lib/LICENSE/required/provenance/version/license checks/forbidden other node_modules/dev deps/tamper/missing/extra/forbidden/deterministic rebuild/manifest/checksum/format compatibility/Node-builtins-only builder; consumer smoke extracted archive offline isolated HOME/no global/no npm/network pilot+existing and fresh runtime-only checkout after npm ci/no dev deps offline staging exact closure documented limits preserving standalone skills/activation/rollback/upgrade; check-catalog runtime dep/archive prerequisites/descriptions/tests/docs parity 15/4/7 static validator; truthful README/CONTRIBUTING/SECURITY/threat-model/release-archive guide/architecture/CLI/check-catalog docs one dep MIT license/provenance/archive/offline/update/advisory/residual no scanner clean claim; exact pilot evidence commands/results/counts/dependency/golden/control/archive/manifest/checksum/license/offline/measured #116-protocol raw samples host/platform/Node/npm/no threshold/owned-code delta/observed-vs-unverified; only 26 files; no full migration/second dep/scripts/CI/bundler/tag/schema-authority-behavior/history rewrite/docs README/global mutation/paid draw (source: SPEC-0195 Prompt Notes Entities).

## Approach

- [required] Read merged SPEC-0192/SPEC-0194/ADR-0011/golden contract; verify Commander exact dependency/lock; implement strict TS src/cli pilot + thin bin wiring + dependency-cruiser confinement preserving golden contract; add native-control/pilot tests; update archive allowlist/verifier/provenance tests and offline consumer smoke for archive+runtime checkout; update check-catalog/tests/docs and truthful runtime-dependency docs; measure pilot/native/startup/archive/footprint/test cost under #116 protocol; record evidence/limits; update spec Results/status implemented; run gates/spec-check; commit locally (source: SPEC-0195 Prompt Notes Approach).

## Structure

- [write] `src/cli/main.ts` (source: SPEC-0195 files)
- [write] `src/cli/registry.ts` (source: SPEC-0195 files)
- [write] `src/cli/errors.ts` (source: SPEC-0195 files)
- [write] `src/cli/commands/capabilities.ts` (source: SPEC-0195 files)
- [write] `bin/peritia.mjs` (source: SPEC-0195 files)
- [write] `.dependency-cruiser.mjs` (source: SPEC-0195 files)
- [write] `package.json` (source: SPEC-0195 files)
- [write] `package-lock.json` (source: SPEC-0195 files)
- [write] `scripts/lib/cli.test.mjs` (source: SPEC-0195 files)
- [write] `scripts/lib/cli-pilot.test.mjs` (source: SPEC-0195 files)
- [write] `scripts/lib/release-archive.mjs` (source: SPEC-0195 files)
- [write] `scripts/lib/release-archive.test.mjs` (source: SPEC-0195 files)
- [write] `scripts/check-consumer-smoke.mjs` (source: SPEC-0195 files)
- [write] `scripts/lib/consumer-smoke.test.mjs` (source: SPEC-0195 files)
- [write] `scripts/lib/check-catalog.mjs` (source: SPEC-0195 files)
- [write] `scripts/lib/check-catalog.test.mjs` (source: SPEC-0195 files)
- [write] `docs/evals/check-catalog.md` (source: SPEC-0195 files)
- [write] `docs/cli.md` (source: SPEC-0195 files)
- [write] `docs/architecture.md` (source: SPEC-0195 files)
- [write] `docs/guides/release-archive.md` (source: SPEC-0195 files)
- [write] `README.md` (source: SPEC-0195 files)
- [write] `CONTRIBUTING.md` (source: SPEC-0195 files)
- [write] `SECURITY.md` (source: SPEC-0195 files)
- [write] `docs/security/threat-model.md` (source: SPEC-0195 files)
- [write] `docs/evals/cli-commander-pilot.md` (source: SPEC-0195 files)
- [write] `docs/specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md` (source: SPEC-0195 files)
- [read] docs/specs/active/SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline.md (source: SPEC-0195 source docs)
- [read] docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md (source: SPEC-0195 source docs)
- [read] bin/peritia.mjs (source: SPEC-0195 source docs)
- [read] tsconfig.json (source: SPEC-0195 source docs)
- [read] .dependency-cruiser.mjs (source: SPEC-0195 source docs)
- [read] package.json (source: SPEC-0195 source docs)
- [read] package-lock.json (source: SPEC-0195 source docs)
- [read] scripts/lib/release-archive.mjs (source: SPEC-0195 source docs)
- [read] scripts/lib/release-archive.test.mjs (source: SPEC-0195 source docs)
- [read] scripts/check-consumer-smoke.mjs (source: SPEC-0195 source docs)
- [read] scripts/lib/consumer-smoke.test.mjs (source: SPEC-0195 source docs)
- [read] scripts/lib/check-catalog.mjs (source: SPEC-0195 source docs)
- [read] scripts/lib/check-catalog.test.mjs (source: SPEC-0195 source docs)
- [read] scripts/lib/cli.test.mjs (source: SPEC-0195 source docs)
- [read] docs/cli.md (source: SPEC-0195 source docs)
- [read] docs/architecture.md (source: SPEC-0195 source docs)
- [read] docs/guides/release-archive.md (source: SPEC-0195 source docs)
- [read] README.md (source: SPEC-0195 source docs)
- [read] CONTRIBUTING.md (source: SPEC-0195 source docs)
- [read] SECURITY.md (source: SPEC-0195 source docs)
- [read] docs/security/threat-model.md (source: SPEC-0195 source docs)
- [read] docs/evals/check-catalog.md (source: SPEC-0195 source docs)
- [read] `backlog/tasks/task-221 - cli-Commander-TypeScript-pilot-and-self-contained-archive-distribution.md` (source: SPEC-0195 source docs)

## Operations

- [required] Step 1: read merged SPEC-0192/SPEC-0194/ADR-0011/golden contract; verify exact Commander metadata/lock/license/engines/zero deps/integrity/provenance; inspect archive/consumer smoke/check-catalog/docs claims. (source: SPEC-0195 Scope F0, AC-1)
- [required] Step 2: add exact dependency/lock; implement strict TS src/cli Commander pilot + thin bin wiring preserving frozen contract + boundary confinement; add/update cli pilot/golden/CLI tests; run tsc/boundaries/cli tests. (source: SPEC-0195 Scope F0–F1, AC-1, AC-2)
- [required] Step 3: update archive allowlist/verifier/provenance/security tests and consumer smoke offline extracted-archive + clean runtime checkout after npm ci (no dev deps); update check-catalog/tests/docs; update truthful runtime-dependency docs. (source: SPEC-0195 Scope F1, AC-3, AC-4)
- [required] Step 4: measure startup/help/invalid invocation/archive bytes/entry count/footprint/owned parser delta/typecheck-test cost under #116 protocol; write `docs/evals/cli-commander-pilot.md` exact commands/results/limits/observed-vs-unverified; update spec Results/status implemented; run all declared gates/spec-check `--base HEAD~1`; confirm only 26 declared files changed; commit locally Conventional Commit; no push/tag. (source: SPEC-0195 Scope F2, AC-4, AC-5)

## Norms

- [required] Preserve exact CLI contract/behavior, single-source typed command definitions, confinement/reuse, truthful dependency/docs/security/archive provenance, offline zero-install consumer UX, honest measurements/limits, model-free temp tests, no overclaim, Conventional Commit locally, no push (source: SPEC-0195 Prompt Notes Norms).

## Safeguards

- [required] Never migrate non-pilot command families or drift CLI UX/help/options/verbs/output/exits; never add second runtime/dev dependency/package scripts/CI workflow/bundler/second runtime/registry publish/tag/consumer npm install/dev copy; never place Commander outside src/cli/domain effects in parser callbacks/process.exit in tests; never include non-allowlisted node_modules/forbidden/tamper files; never fake archive/offline/measurement/clean-scan claims or ignore failed verification; never modify schemas/authority/activation/evidence/review/policy/agents; never mutate real repo/global/leave temp fixtures; never rewrite historical evidence/edit docs/README.md/files outside 26 declared; no paid/model/network draw/tag (source: SPEC-0195 Prompt Notes Safeguards).

## Verification

- [required] [AC-1] Verify only exact Commander 15.1.0 runtime dependency/lock/provenance; TS src/cli modules strict Commander confined/exitOverride/no process.exit/no policy effects; dependency-cruiser confinement rule tested positive/negative; inspect/run tsc/boundaries/tests. (source: SPEC-0195 AC-1)
- [required] [AC-2] Verify thin bin routing preserves unmodified frozen cli-contract-v1 golden tests for all cases; cli-pilot tests Commander vs native util.parseArgs/static control, no process.exit/no-child/read-only no writes/cleanup, other commands unchanged; run cli-pilot/cli-contract/cli tests. (source: SPEC-0195 AC-2)
- [required] [AC-3] Verify archive exact allowlisted Commander closure LICENSE/provenance/version, rejects other node_modules/dev deps/tamper/missing-extra/forbidden, deterministic byte-identical/checksum/manifest/format compatibility; consumer smoke extracted archive offline isolated HOME and fresh runtime-only checkout after npm ci no dev deps offline preserving existing smoke; check-catalog parity/tests/docs; run archive/consumer-smoke/check-catalog tests. (source: SPEC-0195 AC-3)
- [required] [AC-4] Verify docs truthful one pinned runtime dependency/LICENSE/archive/offline/update/advisory/residual and evidence exact commands/results/counts/metrics/observed-vs-unverified limits; no overclaim; inspect docs/run gates. (source: SPEC-0195 AC-4)
- [required] [AC-5] Verify only 26 declared files changed and every listed gate/spec-check passes. (source: SPEC-0195 AC-5)

Done when every acceptance criterion passes, every listed gate is green with only the 26 declared files changed, and this spec's Results and status are updated.
