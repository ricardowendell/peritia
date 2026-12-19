---
id: SPEC-0195
title: Commander TypeScript CLI pilot and self-contained archive distribution
status: implemented
priority: high
milestone: V2.28.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-221
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-221 - cli-Commander-TypeScript-pilot-and-self-contained-archive-distribution.md
  - https://github.com/ricardowendell/peritia/issues/122
  - https://github.com/ricardowendell/peritia/issues/71
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/111
  - backlog/tasks/task-220 - cli-frozen-CLI-contract-inventory-and-Commander-runtime-dependency-ADR.md
  - docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/analysis/architecture/cli-contract-inventory.md
  - scripts/lib/fixtures/cli-contract-v1.json
  - bin/peritia.mjs
  - tsconfig.json
  - .dependency-cruiser.mjs
  - package.json
  - package-lock.json
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/check-consumer-smoke.mjs
  - scripts/lib/consumer-smoke.test.mjs
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - scripts/lib/cli.test.mjs
  - docs/cli.md
  - docs/architecture.md
  - docs/guides/release-archive.md
  - README.md
  - CONTRIBUTING.md
  - SECURITY.md
  - docs/security/threat-model.md
  - docs/evals/check-catalog.md
depends_on:
  - SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline
  - SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision
blocks:
  - SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap
files:
  - src/cli/main.ts
  - src/cli/registry.ts
  - src/cli/errors.ts
  - src/cli/commands/capabilities.ts
  - bin/peritia.mjs
  - .dependency-cruiser.mjs
  - package.json
  - package-lock.json
  - scripts/lib/cli.test.mjs
  - scripts/lib/cli-pilot.test.mjs
  - scripts/lib/release-archive.mjs
  - scripts/lib/release-archive.test.mjs
  - scripts/check-consumer-smoke.mjs
  - scripts/lib/consumer-smoke.test.mjs
  - scripts/lib/check-catalog.mjs
  - scripts/lib/check-catalog.test.mjs
  - docs/evals/check-catalog.md
  - docs/cli.md
  - docs/architecture.md
  - docs/guides/release-archive.md
  - README.md
  - CONTRIBUTING.md
  - SECURITY.md
  - docs/security/threat-model.md
  - docs/evals/cli-commander-pilot.md
  - docs/specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md
tests:
  - node --test scripts/lib/cli-pilot.test.mjs
  - node --test scripts/lib/cli-contract.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/release-archive.test.mjs
  - node --test scripts/lib/consumer-smoke.test.mjs
  - node --test scripts/lib/check-catalog.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md --base HEAD~1
---

# SPEC-0195: Commander TypeScript CLI pilot and self-contained archive distribution

> **V2.28.0 #122 P0 ARCH7 slices 2–3; depends SPEC-0192/SPEC-0194.**
> Implements the accepted ADR-0011 exact pinned Commander runtime dependency
> confined to `src/cli`, the bounded TS pilot for the representative read-only
> `capability list|show|doctor` family against a native `util.parseArgs` control,
> and the self-contained archive distribution (allowlisted dependency closure,
> license/provenance, offline smoke). Preserves the frozen CLI contract exactly;
> full command-family migration remains deferred.

## Purpose

With the CLI contract frozen and ADR-0011 accepted, this slice proves Commander
can replace bespoke parsing for one real read-only family without behavior drift:
typed command definitions confined to `src/cli` validate/transform argv and
delegate existing capability behavior, while the thin `bin/peritia.mjs` launcher
keeps all other commands/dispatch intact. Because the extracted release archive
must still run offline with no consumer npm install, the single approved runtime
dependency is allowlisted into the archive with its license/provenance and
verified by deterministic release/consumer-smoke tests and tests; all truthful
runtime-dependency claims/docs are updated. No full CLI rewrite, no new verbs,
no UX/help drift.

## User Outcome

The existing `peritia capability list|show|doctor` commands are parsed through a
typed Commander registry in `src/cli` and behave exactly as the frozen
`cli-contract-v1` golden fixture (help/usage/exit/stdout/stderr/no-child/direct
parity/JSON/comma/path options), with a native `util.parseArgs`/static control
in tests proving the same parsed semantics and measured cold-startup/owned-code/
archive comparison. `commander@15.1.0` (exact pin, MIT, lockfile integrity) is
the one approved runtime dependency, imported only under `src/cli/**` and
enforced by dependency-cruiser. The release archive deterministically includes
exactly the allowlisted Commander runtime closure + LICENSE/provenance, rejects
dev deps/other node_modules, and passes offline isolated-HOME smoke from the
extracted archive and a clean runtime checkout; docs/security/supply-chain/
check-catalog claims are truthful. No other CLI family is migrated.

## Scope

- **F0 — Commander Runtime Dependency and CLI-only boundary
  (`package.json`, `package-lock.json`, `.dependency-cruiser.mjs`,
  `src/cli/**`, `bin/peritia.mjs`).**
  - Add exact runtime dependency `"commander": "15.1.0"` per ADR-0011 after
    re-verifying package metadata/lock/provenance/license MIT/engines Node>=22.12
    /zero runtime dependencies/integrity; update `package-lock.json` consistently
    (root dependencies + exact locked commander package, integrity preserved;
    dev tooling pins unchanged; no new transitive runtime dependency; no package
    scripts/CI workflow/package identity/version change). If a hard verification
    fails, stop/fallback per ADR-0011 rather than guess.
  - Add strict Node 24 erasable TS modules under `src/cli/`:
    `registry.ts` (typed command/option descriptors and single definitions for
    `capability` nested commands `list`/`show`/`doctor`, no duplicate definitions
    elsewhere), `commands/capabilities.ts` (handlers translating validated typed
    options into the existing legacy capability-discovery invocation without
    shell/flag rewriting/domain policy/filesystem effects/trust changes),
    `errors.ts` (typed usage/Commander error mapping/exit semantics, safe output),
    `main.ts` (Commander program wiring with `exitOverride`/`configureOutput` or
    equivalent so parsing/handlers do not call `process.exit`; deterministic
    exit-0 help/version vs exit-2 usage/invalid invocations preserving frozen
    output/behavior). One definition owns name/description/options/arity/help/
    usage/exit/effect; no custom framework layered atop Commander.
  - Wire `bin/peritia.mjs` as thin launcher: route the pilot `capability` family
    through `src/cli/main.ts` and remove its duplicate capability command/help
    definitions from the launcher; keep existing static dispatch/help behavior
    for all non-pilot commands unchanged (no other family migration). Preserve
    every frozen CLI contract case exactly, including root help listing,
    `capability list|show|doctor` help/usage/errors (`--help`/`-h`), option
    defaults/repeatability/comma lists/paths with spaces/JSON/`--`, unknown/
    duplicate/missing flags/values, exit 2 with no child spawn, child
    stdout/stderr/exit/signal passthrough, wrapper-vs-direct parity and
    read-only/paid authority boundaries; no intentional UX/help delta.
  - Add a dependency-cruiser rule (e.g. `cli-library-confinement`) that permits
    the `commander` external import only from `src/cli/**` and forbids it from
    kernel/capabilities/adapters/scripts/bin/skills; preserve all existing
    kernel/cycle/eval-lab/skill/debt rules and pure/effect direction. Validate
    the rule with positive `src/cli` usage and negative temp fixture/rule test.

- **F1 — Pilot tests/control, archive allowlist/provenance and offline smoke
  (`scripts/lib/cli-pilot.test.mjs`, `scripts/lib/cli.test.mjs`,
  `scripts/lib/release-archive.mjs`, `scripts/lib/release-archive.test.mjs`,
  `scripts/check-consumer-smoke.mjs`, `scripts/lib/consumer-smoke.test.mjs`,
  `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`,
  `docs/evals/check-catalog.md`).**
  - Add `scripts/lib/cli-pilot.test.mjs` model-free tests with temp fixtures/
    isolated environment: Commander pilot vs a native `node:util` `parseArgs`/
    static control for representative valid/invalid capability argv (options/
    defaults/repeat/comma/paths/--/JSON/help/errors), exact frozen golden
    contract regression (`cli-contract.test.mjs` remains green unmodified),
    `exitOverride`/configureOutput/no `process.exit` behavior in parsing tests,
    no child spawn on invalid usage, child passthrough/signal where
    deterministic, read-only/no repo-global writes, and source/static check that
    only `src/cli` imports Commander and no domain/fs/process policy lives in
    parser callbacks. Keep existing `scripts/lib/cli.test.mjs` green; update it
    only for truthful pilot/help/help-parity assertions (behavior with users
    unchanged).
  - Release archive:
    * Update `scripts/lib/release-archive.mjs` allowlist/required files and
      verifier/security checks so the archive includes exactly the allowlisted
      runtime Commander closure (`node_modules/commander/package.json`, runtime
      `index.js`/`lib/**`, `LICENSE` and required metadata; exclude readme/
      typings/package-support unless required—choose minimal truthful runtime
      closure and document), exact version `15.1.0`/license provenance checks,
      and still rejects all dev dependencies/other `node_modules`, tampering,
      missing/extra/forbidden files, path traversal/symlinks and forbidden
      content. Preserve deterministic normalized tar/gzip/byte-identical rebuild
      and verified manifest/checksum; update required-file/allowlist metadata and
      rationale truthfully (archive now contains one allowlisted runtime
      dependency with license, builder remains Node-builtins-only). Include
      provenance/integrity metadata without breaking format compatibility
      (additive fields or documented manifest allowlist entries; verify schema/
      version compatibility and existing tamper/negative fixtures).
    * Update `scripts/lib/release-archive.test.mjs` positive/negative tests and
      expected entry/allowlist/license/version/tamper cases; ensure other
      `node_modules`/dev deps and license/package tamper fail.
    * Update `scripts/check-consumer-smoke.mjs` and `scripts/lib/consumer-smoke.test.mjs`
      to run the extracted archive **offline** with isolated HOME/no global
      tools/no network/npm-install and prove the pilot `capability list|show|
      doctor` plus existing commands work using included allowlisted dependency
      closure; for clean-checkout proof stage a fresh runtime-only checkout with
      the exact installed runtime dependency closure from the already-npm-ci'd
      checkout (no dev dependencies) and run offline—document the exact method/
      prerequisite (`npm ci --ignore-scripts --no-audit --no-fund` happened
      before release:check; no network in smoke; dev tooling absent). Keep
      standalone skills/activation/rollback/upgrade smoke behavior working.
    * Update check-catalog tool prerequisites/descriptions/tests+docs to record
      the one exact runtime dependency and archive/license behavior truthfully
      (no new package script/CI job); keep catalog parity 15 checks/4 profiles/
      7 differences (or actual unchanged) green and validator never executes
      checks.
  - Update truthful documentation claims:
    * `README.md` package identity/distribution section (one pinned runtime
      dependency `commander@15.1.0`, MIT, only runtime dependency; zero claim
      replaced; preview archive includes allowlisted dependency/license/offline
      smoke; no published release/npm/installer claim).
    * `CONTRIBUTING.md` prerequisites/runtime dependency wording (`npm ci
      --ignore-scripts --no-audit --no-fund` installs exact Commander; no other
      runtime deps; dev tooling still pinned dev only; no inventing commands).
    * `SECURITY.md` and `docs/security/threat-model.md` supply-chain inventory/
      R-11/install/advisory/update policy: one exact-pinned runtime dependency
      Commander 15.1.0 MIT with lockfile integrity/zero transitive deps/
      provenance/license in archive; no scanner/clean bill of health/network
      guarantee claim; rollback/update policy; devDeps unchanged.
    * `docs/guides/release-archive.md` archive contents/allowlist/license/
      provenance/clean-checkout vs extracted-archive offline behavior and
      package identity/distribution status; `docs/architecture.md` thin CLI/CLI
      library confinement/dependency invariant update (one approved runtime CLI
      dependency under src/cli, ADR-0011; no architecture layer/policy change);
      `docs/cli.md` current pilot/contract wording without changing behavior/
      commands/options/help contract; `docs/evals/check-catalog.md` prerequisite/
      archive description.
    * Preserve historical specs/runs/evals; do not rewrite old archive/quality
      baseline evidence as current.

- **F2 — model-free pilot evidence and measurements
  (`docs/evals/cli-commander-pilot.md`).**
  - Record exact commands/results/limits: dependency version/metadata/license/
    integrity/provenance verification, golden contract pass (`cli-contract`
    unchanged), Commander vs native control case matrix, pilot/CLI tests counts,
    archive allowlist/files/size/SHA-256/byte-identical rebuild/manifest/
    checksum/license entry/negative tamper cases, extracted-archive offline
    isolated-HOME smoke and clean-checkout runtime-closure smoke, behavior
    parity (help/version/exit/stdout/stderr/no-child/signal if tested) and
    measured comparisons under existing #116 protocol where feasible: cold CLI
    startup/help/invalid invocation (pilot vs pre-change/native control),
    archive bytes/entry count, dependency footprint/transitive count, owned
    parser code removed/remaining (`bin/peritia.mjs` line delta and `src/cli`
    size—size alone not benefit), typecheck/boundary/test cost; raw samples/
    host/platform/Node/npm, no threshold/superiority claim. Honest unverified
    limits: no Linux/Windows local run unless observed, no real published GitHub
    release/live publish, no consumer external trial, no full CLI migration,
    no security scanner clean claim; update spec Results/status implemented exact
    counts/files.

## Non-Goals

- No full command-family migration (#122 slices 4–5): only `capability list|
  show|doctor` pilot; all other commands/help/behavior remain static and
  untouched; no new verbs/options/aliases/removals/help-UX changes; no merging
  eval runner semantics/standalone skills.
- No second runtime dependency/transitive runtime dep, new dev dependency,
  package script/CI workflow/job/permissions/pins change, package identity/
  version bump, bundler/build step, registry/npm publish, tag or consumer npm
  install requirement; no copying dev deps/node_modules outside the exact
  allowlisted Commander closure; no secret/keychain/network/model/paid draw.
- No schema/authority/activation/evidence/review behavior change, no policy/
  agent layer, no change to version/exit/JSON envelopes, no replacing
  assessment/enforcement boundaries; no #120 extraction/#112 assessment/#123
  property-mutation/#114 diagrams/#119 EV3 work.
- No fabricated measurements/clean-scan/dependency claims; no historical
  evidence rewrite, no `docs/README.md` edit (activation/closure bookkeeping),
  no global/real project mutation or temporary artifacts left behind.

## Acceptance Criteria

1. `package.json` adds exactly `"dependencies": {"commander": "15.1.0"}` with
   exact lockfile integrity/version/root metadata consistent and no other
   runtime dependency; Commander import is confined to `src/cli/**` and
   enforced by a passing dependency-cruiser rule plus positive/negative tests;
   strict TS `src/cli/{main,registry,errors,commands/capabilities}.ts` uses
   Commander with `exitOverride`/configured output, single typed command
   definitions, no `process.exit`/domain policy/effect in parser callbacks, and
   delegates existing capability behavior.
2. `bin/peritia.mjs` routes the pilot `capability list|show|doctor` family
   through the thin TS CLI without duplicate capability definitions while all
   other commands remain unchanged; frozen `cli-contract-v1` golden tests pass
   unmodified for all help/usage/exit/stdout/stderr/no-child/direct-parity/JSON/
   comma/path/passthrough cases; new `cli-pilot.test.mjs` compares Commander vs
   native `util.parseArgs`/static control, proves no `process.exit`/no-child
   invalid behavior/no writes and pilots pass.
3. Release archive includes exactly the allowlisted Commander runtime closure
   with LICENSE/provenance and exact version `15.1.0`, rejects other
   `node_modules`/dev deps/tamper/missing/extra/forbidden content, remains
   deterministic/byte-identical with manifest/checksum; release-archive and
   consumer-smoke tests prove extracted archive runs offline/isolated HOME/no
   global tools, and fresh runtime checkout (after npm ci, no dev deps) runs
   offline; check-catalog prerequisites/tests/docs truthful and green.
4. README/CONTRIBUTING/SECURITY/threat-model/release-archive guide/architecture/
   CLI/check-catalog docs accurately describe one pinned runtime dependency,
   license/provenance/archive/offline/update/advisory/residual limits;
   `docs/evals/cli-commander-pilot.md` records exact commands/results/counts/
   archive/manifest/checksum/metrics/observed-vs-unverified limits without
   security/success/overclaim; spec Results/status implemented exact files/
   counts.
5. Only the 26 declared files change; `node --test
   scripts/lib/cli-pilot.test.mjs`, `node --test
   scripts/lib/cli-contract.test.mjs`, `node --test scripts/lib/cli.test.mjs`,
   `node --test scripts/lib/release-archive.test.mjs`, `node --test
   scripts/lib/consumer-smoke.test.mjs`, `node --test
   scripts/lib/check-catalog.test.mjs`, `node --test scripts/lib/*.test.mjs`,
   `npx tsc --noEmit`, `npm run --silent boundaries`, `node
   scripts/check-docs-assurance.mjs`, `node
   scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST read merged SPEC-0192 rules, SPEC-0194
  frozen CLI contract/golden fixture and accepted ADR-0011, then add exactly
  `"dependencies": {"commander":"15.1.0"}` to `package.json` and consistent
  exact `package-lock.json` root/commander integrity/version/dev-flag metadata
  after re-verifying metadata/license MIT/Node>=22.12/zero runtime deps/
  provenance; no other runtime dependency/dev-dep/package-script/CI/identity
  change; if hard verification fails stop/fallback per ADR-0011 not guess. It
  MUST add strict Node24-erasable TS `src/cli/registry.ts`,
  `src/cli/commands/capabilities.ts`, `src/cli/errors.ts`, `src/cli/main.ts`:
  single typed Commander definitions for `capability list|show|doctor`,
  `exitOverride`/configureOutput or equivalent no process.exit in parser/tests,
  handlers validate/translate typed options to existing capability-discovery
  behavior without shell/flag rewriting/domain policy/filesystem effects/trust
  changes, no duplicate definitions. It MUST make `bin/peritia.mjs` a thin
  launcher routing pilot family through src/cli/main.ts/removing duplicate
  capability definitions while leaving every other command/help/dispatch
  unchanged, preserving the complete frozen `cli-contract-v1` contract exactly
  (help/usage/version/exit/stdout/stderr/no-child/direct parity/JSON/comma/
  paths/passthrough/signal where deterministic; no UX drift; if exact
  constraints fail report blocker/fallback instead of bypassing/cheating).
  It MUST add dependency-cruiser `cli-library-confinement` rule allowing
  commander only from `src/cli/**` (preserve existing rules/debt) with
  positive/negative evidence. It MUST add model-free
  `scripts/lib/cli-pilot.test.mjs` comparing Commander pilot vs native
  `node:util` parseArgs/static control, golden contract regression unmodified,
  no process.exit, no-child invalid/read-only zero-write, source/static
  confinement/pilot handlers no effect policy, temp fixture cleanup, and keep
  `scripts/lib/cli.test.mjs`/golden tests green. It MUST update
  `scripts/lib/release-archive.mjs`/tests so archive includes exactly
  allowlisted `node_modules/commander` package.json/runtime index.js/lib/**
  LICENSE and required metadata at exact version/provenance/license, rejects
  all other node_modules/dev deps/missing/extra/tamper/forbidden content,
  preserves deterministic byte-identical rebuild/manifest/checksum/format
  compatibility and adds truthful allowlist/required/license/provenance checks;
  builder stays Node-builtins-only. It MUST update `scripts/check-consumer-smoke.mjs`
  and consumer-smoke tests to prove extracted archive runs offline isolated
  HOME/no global tools/no npm/network for pilot and existing commands using
  included dependency, and fresh runtime-only checkout after npm ci (no dev
  deps) runs offline by staging exact installed runtime closure (document
  prerequisite/method/limits), preserving skill/activation/rollback/upgrade
  smoke. It MUST update `scripts/lib/check-catalog.mjs`/tests and
  `docs/evals/check-catalog.md` truthfully for exact runtime dependency/archive
  descriptions/prerequisites keeping catalog parity green and validator static;
  docs updates: README package identity/distribution one exact runtime dep/
  MIT/allowlisted archive/offline/no publication claim, CONTRIBUTING prerequisites
  exact npm ci/runtime dep/no invented commands, SECURITY + threat-model
  supply-chain inventory/R-11/install/advisory/update/archive license/
  provenance/residual no-scanner/network claim, release-archive guide archive
  contents/clean-checkout-vs-extracted offline/package identity, architecture
  thin CLI/CLI library confinement/one approved runtime CLI dependency
  ADR-0011, docs/cli current pilot wording preserving contract, and
  `docs/evals/cli-commander-pilot.md` exact commands/results/counts/dependency/
  golden/control/archive/manifest/checksum/license/negative/offline smoke/
  measured cold startup, archive bytes, footprint, owned parser delta/typecheck/
  boundaries/test cost under existing #116 protocol raw samples/host/platform/
  Node/npm/no threshold/observed-vs-unverified limits (no Linux/Windows local,
  no publication/live release, no full migration, no scanner clean claim). It
  MUST NOT migrate other command families, change CLI UX/help/options/verbs,
  add second runtime/dev dep/package scripts/CI/bundler/second runtime/registry
  publish/tag/consumer npm install/dev copy, modify schemas/authority/activation/
  evidence/review/policy/agents, implement #120/#112/#123/#114/#119, fabricate
  measurements/clean-scan/security claims, mutate real repo/global/leave temp
  files, rewrite historical evidence or edit `docs/README.md`/files outside 26
  declared. It SHOULD reuse existing helpers and frozen contract fixture,
  preserve exact behavior/parity and old keys/tests, update spec Results/status
  implemented exact counts, run all declared gates/spec-check, commit locally
  Conventional Commit without push.
- Entities: package.json exact dependencies commander 15.1.0 + lock integrity/
  no extra runtime dep; strict TS src/cli main/registry/errors/commands/
  capabilities single definitions Commander exitOverride/configured output no
  process.exit/typed options/delegate existing capability no policy-effects-
  shell; thin bin launcher pilot route no duplicate capability definitions and
  other commands unchanged; frozen cli-contract-v1 golden parity help/usage/
  version/exit/stdout/stderr/no-child/direct/JSON/comma/paths/`--`/passthrough/
  signal; dependency-cruiser cli-library-confinement Commander only src/cli
  positive/negative; cli-pilot.test native util.parseArgs/static control/
  golden regression/process.exit/no-child/read-only zero writes/source
  confinement/cleanup; release archive allowlist exact commander package.json/
  index.js/lib/LICENSE required/forbidden other node_modules/dev deps/tamper/
  missing-extra/forbidden/provenance/version/license deterministic byte-identical/
  format compatibility/builder builtins-only; consumer smoke extracted archive
  offline isolated HOME/no global/no npm/network pilot+existing + fresh
  runtime-only checkout after npm ci no dev deps offline exact closure staged
  prerequisite/method/limits preserving skills/activation/rollback/upgrade;
  check-catalog runtime dependency/archive descriptions/prerequisites parity
  15/4/7 tests/docs validator never executes; docs README/CONTRIBUTING/SECURITY/
  threat-model release guide architecture CLI check-catalog truthful one runtime
  dep MIT archive license provenance update/advisory/no scanner claim; pilot
  evidence exact commands/results/counts/dependency/golden/control/archive/
  manifest/checksum/license/negative/offline/measurements raw samples/host/
  platform/Node/npm/no threshold/observed-vs-unverified; only 26 files; no full
  migration/UX drift/second dep/scripts/CI/bundler/tag/schema-authority-
  behavior/#120/#112/#123/#114/#119/fabrication/global mutation/history rewrite/
  docs README edit.
- Approach: Read merged SPEC-0192/SPEC-0194/ADR-0011/golden contract; verify
  exact dependency/lock; add TS CLI pilot/Commander confinement and thin bin
  wiring preserving golden contract; implement native-control/pilot tests;
  update archive allowlist/verifier/provenance/tests and offline consumer
  smoke for archive+runtime checkout; update check-catalog/tests/docs and all
  truthful runtime-dependency docs; measure pilot/native/startup/archive/metrics
  model-free under #116 protocol; record evidence/limits; update spec Results/
  status implemented; run all gates/spec-check; commit locally.
- Structure: `src/cli/main.ts`, `src/cli/registry.ts`, `src/cli/errors.ts`,
  `src/cli/commands/capabilities.ts`, `bin/peritia.mjs`,
  `.dependency-cruiser.mjs`, `package.json`, `package-lock.json`,
  `scripts/lib/cli.test.mjs`, `scripts/lib/cli-pilot.test.mjs`,
  `scripts/lib/release-archive.mjs`, `scripts/lib/release-archive.test.mjs`,
  `scripts/check-consumer-smoke.mjs`, `scripts/lib/consumer-smoke.test.mjs`,
  `scripts/lib/check-catalog.mjs`, `scripts/lib/check-catalog.test.mjs`,
  `docs/evals/check-catalog.md`, `docs/cli.md`, `docs/architecture.md`,
  `docs/guides/release-archive.md`, `README.md`, `CONTRIBUTING.md`,
  `SECURITY.md`, `docs/security/threat-model.md`,
  `docs/evals/cli-commander-pilot.md`, this spec. No changes to other
  commands/scripts/skills/schemas/history/docs README/ADR-0011.
- Operations: Step 1 inspect merged rules/ADR/golden fixture/current archive/
  consumer smoke/check-catalog/docs claims; verify exact Commander metadata/
  lock/license/engines/provenance. Step 2 add exact dependency/lock; implement
  strict TS src/cli Commander pilot + thin bin wiring preserving frozen contract
  + boundary rule; add/update cli pilot/golden/CLI tests; run tsc/boundaries/
  cli tests. Step 3 update archive allowlist/verifier/provenance/security tests
  and consumer smoke offline extracted-archive + clean runtime checkout after
  npm ci; update check-catalog/tests/docs and truthful runtime-dep docs;
  measure startup/archive/footprint/owned-code/test cost under #116 protocol.
  Step 4 write `docs/evals/cli-commander-pilot.md` exact commands/results/
  limits/observed-vs-unverified; update spec Results/status implemented; run
  all declared gates/spec-check `--base HEAD~1`; confirm only 26 declared files
  changed; commit locally Conventional Commit; no push/tag.
- Norms: Preserve exact CLI contract/behavior, single-source typed command
  definitions, confinement/reuse, truthful dependency/docs/security/archive
  provenance, offline zero-install consumer UX, honest measurements/limits,
  model-free temp tests, no overclaim, Conventional Commit locally, no push.
- Safeguards: Never migrate non-pilot command families or drift CLI UX/help/
  options/verbs/output/exits; never add second runtime/dev dependency,
  package scripts, CI workflow, bundler/second runtime, registry publish/tag,
  consumer npm install or dev-dep copy; never place Commander outside src/cli/
  domain effects in parser callbacks/process.exit in tests; never include
  non-allowlisted node_modules/forbidden/tamper files; never fake archive/offline/
  measurement/clean-scan claims or ignore failed verification; never modify
  schemas/authority/activation/evidence/review/policy/agents; never mutate real
  repo/global/leave temp fixtures; never rewrite historical evidence/edit
  docs/README.md/files outside 26 declared; no paid/model/network draw/tag.
- Tests: cli-pilot test Commander vs native control/golden/unmodified contract/
  no-process.exit/no-child/read-only/source confinement/cleanup; existing cli/
  contract tests; archive allowlist/required/provenance/version/license/
  forbidden other-node_modules/dev-deps/tamper/missing-extra/deterministic
  rebuild/format tests; consumer smoke extracted archive offline isolated HOME
  and runtime checkout after npm ci no dev deps offline; check-catalog/katalog
  parity tests/docs; full lib tests/tsc/boundaries/docs-assurance/transparency/
  catalog/evidence/spec-check; measured #116-protocol pilot/startup/archive/
  footprint/owned-code evidence.

## Results

Implemented in `V2.28.0` as the bounded `SPEC-0195` slice over base `6cc2440`
(Node `v24.22.3`, npm `11.19.1`, macOS 27.2.1 arm64/Apple M4 Max; exactly the
26 declared files changed; no push/tag/publication). Evidence page:
[`docs/evals/cli-commander-pilot.md`](../../evals/cli-commander-pilot.md).

- **Dependency and lockfile (OB-1):** `package.json` adds exactly
  `dependencies: { "commander": "15.1.0" }`; `package-lock.json` root
  dependencies and `node_modules/commander` entry are consistent (version
  `15.1.0`, MIT, engines `>=22.12.0`, integrity
  `sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==`,
  no `dev: true`); metadata/license/engines/zero runtime deps/no install script
  re-verified from lock/installed package and cached tarball SHA-512; no other
  dependency, package script, CI, identity or devDependency change. Installed
  archive closure is 9 files / 129,880 bytes (full package 12 files / 207,052
  bytes); runtime dependencies 1, transitive runtime deps 0.
- **Strict TS Commander pilot and confinement (OB-2/OB-4):**
  `src/cli/{main,registry,errors,commands/capabilities}.ts` (strict Node 24
  erasable TS, 510 lines / 17,511 bytes) define the single typed `capability
  list|show|doctor` Commander program with `exitOverride`/captured
  `configureOutput`, no `process.exit`/direct writes, pure handlers that
  validate/translate typed options and forward original argv unchanged, and no
  domain/fs/process/network/trust policy. `bin/peritia.mjs` (1,126 → 1,058
  lines) lazily imports the pilot only for `capability` and removes duplicate
  capability definitions while all other commands/help/dispatch stay static.
  `.dependency-cruiser.mjs` adds strict `cli-library-confinement` (commander only
  from `src/cli/**`) and preserves rules/debt/options (node_modules exclusion
  refined only for the allowlisted closure); positive/negative temp-fixture
  evidence passes.
- **Contract and tests (OB-3/OB-5):** the frozen `cli-contract-v1` fixture is
  unchanged (SHA-256 `1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955`;
  43 help/88 errors/12 golden/37 parity) and `cli-contract.test.mjs` passes
  unmodified (9/9). New `scripts/lib/cli-pilot.test.mjs` (6/6) compares the
  pilot against independent `node:util` `parseArgs`/static control (35 cases),
  checks the frozen fixture oracle, traps `process.exit`/stream writes, proves
  no child on wrapper errors/help, exact child argv, handler purity,
  source/static confinement, boundary rule fixtures, read-only snapshots and
  temp cleanup. `cli.test.mjs` passes (32/32); full lib suite 648/648;
  `tsc --noEmit` clean; boundaries 139 modules/412 deps clean.
- **Archive and offline consumer smoke (OB-6/OB-7):**
  `scripts/lib/release-archive.mjs` allowlists exactly the 9-file Commander
  closure (`package.json`, `index.js`, `lib/*.js`, `LICENSE`), pins
  license/version/integrity/registry provenance/file digests and rejects
  missing/extra/tampered/unexpected/other node_modules/dev-dependency content
  while preserving deterministic build/manifest/checksum/extraction
  (633,078 bytes, 232 manifest entries/233 tar entries, SHA-256
  `9f83433b80d33985827c825be0094cd2e9aafc05c1aadeb5dc459ae9b2d508ae`,
  byte-identical same-host rebuild). `release-archive.test.mjs` passes 15/15.
  `check-consumer-smoke.mjs`/tests (5/5) run extracted archive and fresh
  runtime-only checkout (exact staged installed runtime closure, no dev deps)
  under isolated HOME/project/temp and minimal PATH with failing npm/npx stubs;
  checks pass (17 top-level checks; capability list/show/doctor plus
  init/doctor/plan/apply/rollback, standalone/copy/symlink/upgrade/format) with
  isolated HOME unchanged and workspace cleaned.
- **Catalog and truthful docs (OB-8):** `check-catalog` records the exact
  runtime dependency/archive prerequisites and validates dependency pin drift
  while staying 15 checks/4 profiles/7 intentional differences, static
  (11/11 tests). Updated README, CONTRIBUTING, SECURITY, threat model,
  release-archive guide, architecture, CLI contract and check-catalog evidence
  for one pinned MIT dependency, archive closure/license/provenance, offline
  smoke prerequisites/limits, CLI confinement and residual supply-chain/
  scanner/update/rollback limits; no publication claim. Historical/undeclared
  docs outside the 26-file scope were left untouched and are noted in the
  evidence limits. `docs/evals/cli-commander-pilot.md` records exact commands,
  counts, dependency/archive metadata, measured cold startup/typecheck/
  boundaries/test samples under the #116 protocol (single host, raw samples, no
  threshold/superiority claim, archive bytes/footprint, owned parser delta) and
  observed-vs-unverified limits (no Linux/Windows local, no live release/
  publication, no full CLI migration, no scanner clean claim, no OS network
  namespace/signal test).
- **Non-goals preserved (OB-9/OB-10):** no other command-family migration, UX/
  help/option/verb drift, second dependency/script/CI/bundler/tag/publish,
  schema/authority/activation/evidence/review/policy/agent change, historical
  evidence rewrite, `docs/README.md` edit or paid/model/network draw; local
  Conventional Commit only, no push.
