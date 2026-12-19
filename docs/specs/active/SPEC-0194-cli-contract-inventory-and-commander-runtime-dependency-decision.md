---
id: SPEC-0194
title: Frozen CLI contract inventory and Commander runtime dependency/distribution decision
status: implemented
priority: high
milestone: V2.28.0
capabilities:
  - pipeline
  - evidence
  - evals
task: TASK-220
profile: feature
created_at: 2026-12-19
updated_at: 2026-12-19
source_docs:
  - backlog/tasks/task-220 - cli-frozen-CLI-contract-inventory-and-Commander-runtime-dependency-ADR.md
  - https://github.com/ricardowendell/peritia/issues/122
  - https://github.com/ricardowendell/peritia/issues/91
  - https://github.com/ricardowendell/peritia/issues/112
  - https://github.com/ricardowendell/peritia/issues/111
  - https://github.com/ricardowendell/peritia/issues/71
  - bin/peritia.mjs
  - scripts/lib/cli.test.mjs
  - docs/cli.md
  - docs/decisions/README.md
  - docs/decisions/ADR-0007-modular-node-typescript-core.md
  - docs/decisions/ADR-0008-narrow-pure-kernel.md
  - docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
  - package.json
  - package-lock.json
  - scripts/lib/release-archive.mjs
  - scripts/check-consumer-smoke.mjs
  - docs/security/threat-model.md
  - SECURITY.md
depends_on:
  - SPEC-0192-typescript-migration-rules-and-boundary-ratchet-baseline
blocks:
  - SPEC-0195-commander-cli-pilot-and-self-contained-archive-distribution
  - SPEC-0196-architecture-engineering-assessment-quality-attributes-and-staged-roadmap
files:
  - docs/analysis/architecture/cli-contract-inventory.md
  - scripts/lib/fixtures/cli-contract-v1.json
  - scripts/lib/cli-contract.test.mjs
  - docs/decisions/ADR-0011-commander-cli-runtime-dependency.md
  - docs/decisions/README.md
  - docs/evals/cli-contract-inventory.md
  - docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md
tests:
  - node --test scripts/lib/cli-contract.test.mjs
  - node --test scripts/lib/cli.test.mjs
  - node --test scripts/lib/*.test.mjs
  - npx tsc --noEmit
  - npm run --silent boundaries
  - node scripts/check-docs-assurance.mjs
  - node scripts/check-capability-transparency.mjs
  - node scripts/check-catalog.mjs
  - node scripts/check-evidence.mjs
  - node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md --base HEAD~1
---

# SPEC-0194: Frozen CLI contract inventory and Commander runtime dependency/distribution decision

> **V2.28.0 #122 P0 ARCH7 slices 1 + distribution decision (depends SPEC-0192).**
> Freezes the actual current `bin/peritia.mjs` contract in a machine-readable
> golden fixture/test before any launcher/library change, and records the
> human-approved ADR-0011 for one exact pinned Commander runtime dependency
> confined to `src/cli` and distributed self-contained in the allowlisted release
> archive. This spec adds **no dependency, launcher code or archive change**;
> SPEC-0195 implements them only after ADR-0011 is merged.

## Purpose

`bin/peritia.mjs` is now 1,126 lines with 43 help texts, many noun/verb/option
behaviors, wrapper-owned usage errors and direct-script parity. Before replacing
any dispatch with a production CLI library, the current observable contract must
be frozen so later work can prove exact behavior preservation. Separately,
introducing a runtime dependency (Commander) requires a human-approved ADR under
ADR-0007/0008's zero-runtime-dependency rule and a distribution decision before
any runtime import merges: Peritia's release archive is currently self-contained
and runs offline without `node_modules` or npm. This slice delivers those two
foundations without changing product code.

## User Outcome

A maintainer can read one complete CLI contract inventory and machine-readable
golden fixture enumerating every current noun/verb/alias/help/option/default/
repeatability/exit/stdout/stderr/no-child/direct-script parity behavior, plus
model-free golden tests that fail on any unintended drift. The human-approved
ADR-0011 records the exact vetted Commander version (15.1.0 observed at planning;
implementation verifies the registry/lock metadata, license MIT, Node 24
compatibility, zero transitive runtime deps, provenance/integrity and advisory
limitations), why it is confined to `src/cli`, the selected self-contained
archive distribution policy (allowlisted pinned runtime closure + license/
provenance; offline extracted-archive/clean-checkout smoke; no consumer npm
install), rejected alternatives, rollback and upgrade/advisory review. No
package/lockfile/runtime import/archive behavior changes yet.

## Scope

- **F0 — frozen CLI contract inventory and model-free golden tests
  (`docs/analysis/architecture/cli-contract-inventory.md`,
  `scripts/lib/fixtures/cli-contract-v1.json`,
  `scripts/lib/cli-contract.test.mjs`).**
  - Inventory current `bin/peritia.mjs` from actual source/runtime:
    top-level `init`/`doctor`, noun/verb families (`eval`, `skill`, `review`,
    `evidence`, `spec`, `implementation`, `bootstrap`, `capability`,
    `activation`) and all current verbs/options/argument conventions; count
    lines/help constants/commands/options/defaults; list wrapper-owned help/
    usage/error behavior and direct legacy script/child forwarding parity;
    include read-only/paid/authority boundaries and no-new-CLI-verb contract.
  - Freeze a machine-readable golden fixture covering representative AND
    systematic cases: `--help`/`-h`/`help`, `--version`/`-v`, every noun/verb
    help/usage line and valid/invalid `--help` forms; missing/unknown/duplicate
    options, missing option values/value starting with `--`, extra positional
    args, comma-list options, paths with spaces, JSON output shapes/exit codes,
    `--` handling, noun/verb dispatch to existing legacy scripts (using safe
    read-only/temp fixtures where needed), invalid usage exit 2 with empty
    stdout/stderr diagnostics and **no child spawn**, wrapper vs direct script
    parity checks, passthrough options and signal/exit forwarding where
    deterministically testable. Record unreachable/signal cases honestly instead
    of fabricating.
  - Golden tests in `scripts/lib/cli-contract.test.mjs` load the fixture and
    execute `bin/peritia.mjs`/direct scripts only with model-free temp fixtures
    (no model/network/paid draw, no repo/global mutation), asserting exact
    stdout/stderr/exit and no-child behavior (e.g. a PATH sentinel/wrapper or
    invalid invocation proof), cleanup temp dirs. Keep fixture deterministic and
    versioned (`cli-contract-v1`); avoid brittle timestamps/absolute temp paths/
    host-dependent formatting; record normalization rules.
  - Inventory doc summarizes structure, counts, option/repeatability rules,
    fixture/test coverage/lookup/normalization and known limits/unverified
    signal/platform behavior. Do not change `bin/peritia.mjs` or existing tests;
    if an existing behavior looks buggy/inconsistent, freeze observed behavior
    and document it for later approved UX change rather than editing it.

- **F1 — human-approved ADR-0011 and decisions index
  (`docs/decisions/ADR-0011-commander-cli-runtime-dependency.md`,
  `docs/decisions/README.md`).**
  - Follow the repository's ADR conventions (status/date/authority/source/
    context/decision/alternatives/consequences/related records). Record:
    * **Decision:** adopt Commander as the single production CLI parsing library
      confined to `src/cli/**`; no domain policy or filesystem/process effects
      in parser callbacks; wrapper/libraries must preserve exact frozen CLI
      behavior or carry an explicitly human-approved versioned UX change; one
      exact pinned runtime dependency (currently `commander@15.1.0`) in
      `package.json` + lockfile integrity (implementation in SPEC-0195) and no
      transitive runtime dependency unless separately vetted; existing dev-only
      transitive usage does not authorize runtime use until this ADR is merged.
    * **Verified facts at planning/implementation:** verify and record exact
      version, license (MIT observed), `engines` Node >=22.12 (Node 24
      compatible), zero runtime dependencies, published package integrity in
      lockfile, provenance/maintenance record and advisory limits (no scanner
      claim; offline/local checks). If a hard constraint fails at implementation
      (license, engines, integrity/provenance, Node 24 execution, footprint), do
      not guess another version silently—record the failed check and keep the
      native/static fallback decision.
    * **Distribution decision:** self-contained release archive includes the
      exact allowlisted pinned runtime dependency closure **with LICENSE and
      provenance/integrity metadata**, preserving offline zero-install consumer
      workflow; clean checkout uses `npm ci` as today and dev deps are never
      copied/required at runtime. No consumer `npm ci --omit=dev` requirement,
      no network install at run time, no bundled build artifact unless a later
      ADR explicitly approves a bundler. Exact archive allowlist/verification/
      smoke implementation is SPEC-0195; this ADR sets policy and rollback.
    * **Alternatives considered:** status quo/no runtime dep (fallback stays
      valid; not chosen for CLI migration because production Commander pilot is
      requested with measured proof), vendored source snapshot, explicit
      consumer npm install, build-time bundling; each with tradeoffs and
      rejection/conditions. Reject silent copying of dev `node_modules` or
      undeclared transitive closure.
    * **Consequences/rollback/update policy:** archive size/manifest/allowlist/
      license/provenance changes; dependency confinement rule to add to
      dependency-cruiser in SPEC-0195; supply-chain/security review #111 and
      archive ownership #71 constraints; rollback = revert pilot to native/
      static wrapper and remove exact dependency/allowlist/tests; upgrade/
      advisory review human-gated exact pin bump + lockfile + smoke/gates, no
      auto-update/scanner claim.
  - Update `docs/decisions/README.md` index; no other decisions superseded.
  - Confirm ADR authority is the human plan decision (user selected the
    recommended distribution direction on 2026-12-19 during V2.28.0 planning);
    this spec records it as accepted policy direction, not a self-granted
    exception.

- **F2 — exact evidence
  (`docs/evals/cli-contract-inventory.md`).**
  - Record exact model-free commands/results/limits: inventory counts, fixture
    case count/hash, golden test outcomes, normalizations/temp cleanup/no-child
    proof, coverage of help/error/parity/passthrough cases, unverified signal/
    platform/direct-install limitations, ADR verification commands/results
    (license/engines/integrity/zero deps/observed advisory limits) and explicit
    statement that no dependency/package/lockfile/archive/CLI code changed in
    this spec.
  - Update spec Results/status implemented exact counts/changed files; run
    declared gates.

## Non-Goals

- No runtime import of Commander, no `src/cli` implementation, no `bin/peritia.mjs`
  change, no `package.json`/`package-lock.json`/dependency addition, no
  `.dependency-cruiser.mjs`/archive allowlist/check-consumer-smoke change, no
  CLI behavior/help/exit/UX change, no command-family migration (#122 slices 4–5
  deferred), no new CLI verbs/options/aliases or removal/deprecation.
- No new package script/CI workflow/policy/agent/catalog entry, no schema/
  authority/activation/evidence/review behavior change, no bundler/build step/
  second runtime or registry/npm publication.
- No fake/guessed version; no network scanner/clean bill of health claim; no
  dev dependency copy; no failure to record advisory/provenance limits; no
  invented signal/platform observation; no paid/model/network draw in tests.
- No architecture assessment (#112/Spec-0196), activation characterization
  (#120/Spec-0193), D4/D8 diagram publication, historical evidence rewrite,
  `docs/README.md` edit (activation/closure bookkeeping) or tag/global/real
  project mutation.

## Acceptance Criteria

1. `docs/analysis/architecture/cli-contract-inventory.md` accurately enumerates
   the actual baseline `bin/peritia.mjs` nouns/verbs/verbs-options/defaults/
   help/exit/stdout/stderr/no-child/direct-parity behavior and counts, with
   normalization/coverage/limits; no stale or invented command claims.
2. `scripts/lib/fixtures/cli-contract-v1.json` and
   `scripts/lib/cli-contract.test.mjs` model-free golden contract tests pass
   and cover help/version/invalid/duplicate/missing args/comma lists/paths with
   spaces/JSON/no-child-on-invalid/passthrough/direct parity and representative
   temp-fixture valid invocations with deterministic normalization, cleanup and
   no repo/global writes/network/model; they fail if `bin/peritia.mjs` behavior
   drifts.
3. `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` follows ADR
   conventions and records accepted human-approved exact pinned Commander
   dependency/confinement/verification/license/engines/integrity/advisory limits,
   self-contained allowlisted archive distribution decision, rejected
   alternatives, security/supply-chain/#71 constraints, rollback and upgrade
   policy; `docs/decisions/README.md` indexes it; no version guessed.
4. `docs/evals/cli-contract-inventory.md` records exact commands/results/counts/
   fixture hash/tests/ADR verification limits/observed-vs-unverified and states
   no dependency/package/lockfile/archive/CLI output change occurred; all
   declared checks stay green.
5. Only the 7 declared files change; `node --test
   scripts/lib/cli-contract.test.mjs`, `node --test scripts/lib/cli.test.mjs`,
   `node --test scripts/lib/*.test.mjs`, `npx tsc --noEmit`, `npm run --silent
   boundaries`, `node scripts/check-docs-assurance.mjs`, `node
   scripts/check-capability-transparency.mjs`, `node scripts/check-catalog.mjs`,
   `node scripts/check-evidence.mjs` and `node scripts/spec-check.mjs --spec
   docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md --base HEAD~1`
   pass.

## Open Questions

None.

## Prompt Notes

- Requirements: The implementation MUST create
  `docs/analysis/architecture/cli-contract-inventory.md` inventorying actual
  baseline `bin/peritia.mjs` (counts of lines/help constants/commands/options
  discovered from file/runtime) covering every top-level/noun/verb/alias/help/
  option/default/repeatability/exit/stdout/stderr/no-child/direct-script
  parity/read-only-paid-authority boundary and documented normalization/limits.
  It MUST create deterministic `scripts/lib/fixtures/cli-contract-v1.json` and
  model-free `scripts/lib/cli-contract.test.mjs` golden tests using temp
  fixtures/isolated environment and cleanup/no repo-global mutation/no network/
  model that cover `--help`/`-h`/`help`, `--version`/`-v`, all noun/verb usage/
  invalid forms, unknown/duplicate/missing option/value, extra args, comma
  lists, paths with spaces, JSON shapes/exits, `--`, invalid usage exit 2 with
  empty stdout/stderr diagnostics and no child spawn sentinel, wrapper-vs-direct
  script parity, passthrough options and deterministically testable signal/exit
  forwarding; normalize volatile paths/time; assert fixture/hash and fail on
  behavior drift; do not edit bin/peritia.mjs or existing tests. It MUST create
  accepted `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` under
  existing ADR conventions (status/date/authority/source/context/decision/
  alternatives/consequences/related) recording the human-approved plan decision
  (2026-12-19 recommended distribution): adopt Commander as single production CLI
  parsing library confined to `src/cli/**` with no domain policy/effects in
  callbacks and exact frozen behavior preservation; one exact pinned runtime
  dependency `commander` currently 15.1.0 (verify actual registry/lock/engines/
  license/MIT/zero deps/integrity/provenance/advisory limits at implementation,
  do not guess or silently change on hard constraint failure; document native/
  static fallback), promote from existing dev-transitive presence only through
  this ADR; distribution decision: self-contained archive includes exact
  allowlisted runtime dependency closure with LICENSE/provenance/integrity
  metadata preserving offline zero-install consumer workflow, clean checkout
  uses npm ci/dev deps never copied, no consumer npm ci --omit=dev or build-time
  bundle unless later ADR; rejected alternatives/status quo/vendored/npm install/
  bundler with tradeoffs; consequences/rollback native-static/remove dependency-
  allowlist-tests, human-gated exact pin upgrade/advisory review, #111/#71
  constraints; update docs/decisions/README.md index. It MUST create
  `docs/evals/cli-contract-inventory.md` exact commands/results/counts/fixture
  digest/case outcomes/coverage/observed-vs-unverified limits/ADR verification
  results and state no dependency/package-lock/archive/CLI code output changed in
  this slice. It MUST NOT import Commander or add dependencies/devDependencies/
  package.json/package-lock changes, src/cli code, bin changes, boundary config,
  archive allowlist/consumer smoke changes, CLI behavior/help/UX drift/new
  verbs, package scripts/CI/policy/agent/catalog change, schema/behavior
  changes, #119/#112/#120/#123/#114 work, historical rewrite/docs README edit,
  global/real mutation, or paid/model/network draw/tag. It SHOULD keep fixture
  reviewable/deterministic, normalize only truly volatile fields, reuse existing
  test patterns without duplicating huge suites, record real verification limits,
  update spec Results/status implemented exact counts and 7 declared files, run
  all declared gates/spec-check and commit locally Conventional Commit without
  push.
- Entities: actual bin/peritia.mjs 1126-line/43-help baseline nouns/verbs/
  aliases/options/defaults/repeatability/help/usage/exit/stdout/stderr/no-child
  /direct parity/authority-paid boundaries/counts; frozen deterministic
  cli-contract-v1 fixture + model-free golden tests help/version/noun-verb
  usage/invalid unknown-duplicate-missing-value/extra args/comma lists/paths
  spaces/JSON/`--`/exit2-empty-diagnostics-no-child sentinel/wrapper-direct
  parity/passthrough/deterministic signal/exit normalization/temp fixtures/
  cleanup/no writes; ADR-0011 accepted Commander 15.1.0 exact pinned runtime
  dependency confined to src/cli, verified version/license MIT/engines Node24/
  zero deps/integrity/provenance/advisory limits/no scanner claim/no guessed
  version/native-static fallback on hard failure, distribution self-contained
  archive exact allowlisted closure+LICENSE+provenance offline zero-install/
  no consumer npm install/no dev copy/no build bundle unless later ADR,
  rejected alternatives/rollback/upgrade human-gated#111/#71; decisions index;
  evidence exact commands/results/counts/fixture hash/limits/observed-vs-
  unverified/no package-lock/archive/CLI code change; only 7 files; no import/
  dependency/package/archive/bin/behavior/scripts/CI/policy/schema/#112/#120/
  #123/#114/history/docs README/global mutation/paid draw/tag.
- Approach: Inspect bin/peritia.mjs and existing cli tests/scripts/docs to
  inventory; derive and freeze deterministic golden fixture/tests covering
  required matrix and parity/no-child/temp cleanup; verify Commander metadata/
  lock/license/engines/integrity/provenance limits and write accepted ADR-0011/
  decisions index; record evidence exact commands/results/limits; update spec
  Results/status implemented; run gates/spec-check; commit locally.
- Structure: `docs/analysis/architecture/cli-contract-inventory.md`,
  `scripts/lib/fixtures/cli-contract-v1.json`,
  `scripts/lib/cli-contract.test.mjs`,
  `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md`,
  `docs/decisions/README.md`, `docs/evals/cli-contract-inventory.md`, this
  spec. No changes to bin/scripts/src/package/lockfile/dependency-cruiser/
  release-archive/consumer-smoke/configs/historical docs.
- Operations: Step 1 inspect current CLI/help/options/tests/dispatch and
  existing docs to build complete inventory; design deterministic fixture/
  normalization/case matrix and no-child/parity probes. Step 2 verify Commander
  current metadata/lock/license/engines/zero deps/integrity/provenance limits
  and write accepted ADR-0011 + index; write golden fixture/test red-first
  where feasible and run cli-contract/cli/full tests. Step 3 write analysis/
  evidence exact commands/results/coverage/limits; update spec Results/status
  implemented; run all declared gates/spec-check `--base HEAD~1`; confirm only
  7 declared files changed; commit locally Conventional Commit; no push/tag.
- Norms: Freeze behavior before change, truthful inventory/golden cases,
  human-approved exact-pin distribution decision, preserve existing CLI/legacy/
  authority behavior, deterministic model-free temp fixtures/no network,
  explicit observed-vs-unverified limits, Conventional Commit locally, no push.
- Safeguards: Never add Commander import/dependency/package-lock/src-cli/bin/
  archive/boundary config changes in this spec; never guess version/license/
  engines/integrity or claim clean security scan; never claim unmeasured signal/
  platform behavior; never modify/delete existing CLI behavior/tests/schemas/
  history; never copy dev deps/require consumer npm/network or add build;
  never mutate real repo/global/leave temp fixtures; never edit docs/README or
  files outside 7 declared; no paid/model/network draw/tag; no #112/#120/#123/
  #114 work.
- Tests: model-free golden CLI contract temp-fixture tests covering help/
  version/invalid/duplicate/missing/comma/paths/JSON/no-child/parity/passthrough/
  deterministic signal, fixture/determinism/cleanup/no repo writes; existing
  cli.test and full lib tests; tsc/boundaries/docs-assurance/transparency/
  catalog/evidence; ADR/metadata evidence checks; spec-check.

## Results

Implemented model-free in the SPEC-0194 worktree; source baseline
`f7dd35b4960653c5e352d92016c1216027be2067` (Node `v24.22.3`, npm `11.19.1`,
Darwin arm64 macOS 27.2.1), verified against current `main`
`3b4ad838a167087ab3b0374cc094cf0f3cc6a56e` which was merged into the branch as
`91d31a4f06e5cf3540dead1b3fd470e5d4cb905c`. Main's guardrail maintenance commit
`3b4ad83` made the SPEC-0192 TypeScript migration guardrail assertions
additive-tolerant and is main context, not a SPEC-0194 change; exactly the 7
declared files differ from `main`. No Commander import/dependency,
`package.json`/`package-lock.json` change, `src/cli` or `bin/peritia.mjs`
change, archive allowlist/consumer-smoke change, dependency-cruiser config
change, CLI behavior/help/UX change, package script/CI/policy/schema/agent/
catalog change, historical rewrite, global/real mutation or paid/model/network
draw occurred. Review remediation updated the inventory evidence, fixture/tests
(including the observed empty top-level project-value quirk), ADR section
format and these Results in a follow-up commit without changing the 7-file
scope.

Delivered:

- `docs/analysis/architecture/cli-contract-inventory.md` — inventory of the
  actual 1,126-line `bin/peritia.mjs`: 43 help texts, 22 resolved script targets,
  2 top-level commands, 9 nouns, 31 verbs (33 command forms), 8 wrapper option
  sets (27 entries), 14 `forward()` sites, 6 `hasOwn()` call sites + 1 helper
  definition (7 occurrences), aliases/flags, options/defaults/repeatability,
  help/usage/version rules, validator empty-string behavior, exit/stdout/stderr
  contract, no-child behavior, direct-script parity, argument/path/comma/JSON/
  `--` handling, authority/paid/model boundaries, fixture/test coverage and
  observed/unverified limits.
- `scripts/lib/fixtures/cli-contract-v1.json` — 134,234-byte deterministic
  golden fixture (sha256
  `1d48e35c5c4d68b20e491da9b06853166d89a56426b9a47eb9ab8be300b8f955`): 43 help
  texts with aliases, 6 help overrides, 88 wrapper-owned error cases, prototype
  rejection for 9 nouns x 6 keys (+4 extra variants), 12 golden command cases,
  37 wrapper/direct parity cases. Nine of the 12 golden cases carry direct-script parity
  covering 6 distinct scripts and parity cases cover 19 distinct scripts;
  together they cover all 22 legacy script targets (parity alone omits `scripts/check-evidence.mjs`,
  `scripts/activation-rollback.mjs` and
  `skills/bootstrap-project-harness/scripts/harness-state.mjs`; three overlap:
  `scripts/eval.mjs`, `scripts/check-review-gate.mjs`,
  `skills/bootstrap-project-harness/scripts/bootstrap-rust.mjs`). The empty
  `init --project "" --json` case is frozen as an observed validator quirk
  (accepted and forwarded; legacy resolves it to caller cwd). Only isolated
  workspace/repo path and package version are parameterized; no timestamps/temp
  paths stored.
- `scripts/lib/cli-contract.test.mjs` — 9 model-free tests, all pass (9/9),
  using isolated OS temp project/HOME/XDG/TMPDIR fixtures, `t.after` cleanup,
  `NODE_OPTIONS --import` temp sentinel proving no child on help/version/errors/
  prototype rejection, exact golden/parity comparisons (including the empty
  `--project ""` golden case with cwd), workspace snapshots unchanged for
  read-only/refused runs, exit codes 0/1/2/64, `--`/comma/path spaces/JSON/
  passthrough coverage, fixture hash pin and synthetic drift sensitivity, no
  repo/global writes or network/model draws.
- `docs/decisions/ADR-0011-commander-cli-runtime-dependency.md` — accepted
  human-approved decision: one exact pinned `commander@15.1.0` runtime
  dependency confined to `src/cli/**` (dependency-cruiser rule and positive/
  negative evidence in SPEC-0195), no policy/effects in callbacks, exact frozen
  contract preservation, verified MIT license / `engines node >=22.12.0` /
  zero runtime deps / lockfile+schema integrity
  `sha512-cgnQ88TRrWcC7pVq46RzJVRMktu3W2RcbnoidnfBsl1bmDCBwJS/udcIZpKoCrbAYYaCqsz1yZCVIgbIaU3ddQ==`
  / registry signatures present / no `dist.attestations` / advisory-scanner
  limits, self-contained archive allowlisted runtime closure
  (`node_modules/commander` package.json/index.js/lib/** + LICENSE + manifest
  metadata), no consumer npm install/dev copy/build/bundler/second runtime,
  rejected alternatives, top-level Alternatives considered/Consequences
  sections, rollback to native/static (`util.parseArgs`/wrapper), human-gated
  exact-pin upgrade/advisory policy and #111/#71 constraints.
- `docs/decisions/README.md` — ADR-0011 indexed.
- `docs/evals/cli-contract-inventory.md` — exact commands, results, counts,
  fixture digest, coverage/limits, observed-vs-unverified and ADR verification.
- This spec Results/status update.

Verification results (observed in worktree against current `main`): `node
--test scripts/lib/cli-contract.test.mjs` 9/9 pass; `node --test
scripts/lib/cli.test.mjs` 32/32 pass; `node --test scripts/lib/*.test.mjs`
**641 tests, 641 pass, 0 fail**; `npx tsc --noEmit` pass; `npm run --silent
boundaries` pass (no violations); `check-docs-assurance`,
`check-capability-transparency`, `check-catalog`, `check-evidence`,
`validate-skills --root skills` and `eval.mjs check --root skills` pass;
`node scripts/spec-check.mjs --spec docs/specs/active/SPEC-0194-cli-contract-inventory-and-commander-runtime-dependency-decision.md --base main`
passes (`contract holds`); `git diff --name-only main` and `git diff
--name-only main...HEAD` are exactly the 7 declared files; `git diff --check`
is clean; the normal pre-commit hook passes on the follow-up commit.
